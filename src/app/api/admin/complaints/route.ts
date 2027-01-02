import { NextRequest, NextResponse } from "next/server";
import { and, count, desc, eq, ilike, or, SQL } from "drizzle-orm";
import { db } from "@/db";
import { complaints } from "@/db/schema";
import { getAdminSession, isSuperAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, message: "Akses ditolak. Silakan login sebagai aparatur desa." },
      { status: 401 }
    );
  }

  const superAdmin = isSuperAdmin(session);
  if (!superAdmin && !session.assignedCategory) {
    return NextResponse.json(
      { ok: false, message: "Akun belum memiliki kategori aduan yang ditugaskan." },
      { status: 403 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const requestedCategory = (searchParams.get("category") || "").trim();
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(searchParams.get("limit") || "10", 10) || 10)
    );
    const offset = (page - 1) * limit;

    const categoryScope =
      !superAdmin && session.assignedCategory
        ? eq(complaints.category, session.assignedCategory)
        : undefined;

    const conditions: SQL[] = [];
    if (categoryScope) {
      conditions.push(categoryScope);
    } else if (requestedCategory && requestedCategory !== "Semua") {
      conditions.push(eq(complaints.category, requestedCategory));
    }

    if (status && status !== "Semua") conditions.push(eq(complaints.status, status));
    if (q) {
      const pattern = `%${q}%`;
      const cond = or(
        ilike(complaints.ticketCode, pattern),
        ilike(complaints.title, pattern),
        ilike(complaints.reporterName, pattern),
        ilike(complaints.locationText, pattern)
      );
      if (cond) conditions.push(cond);
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ value: total }] = await db
      .select({ value: count() })
      .from(complaints)
      .where(whereClause);

    const items = await db
      .select()
      .from(complaints)
      .where(whereClause)
      .orderBy(desc(complaints.createdAt))
      .limit(limit)
      .offset(offset);

    const withScope = (statusCond: SQL) =>
      categoryScope ? and(categoryScope, statusCond) : statusCond;

    const [waitingRow] = await db
      .select({ value: count() })
      .from(complaints)
      .where(withScope(eq(complaints.status, "Menunggu")));
    const [processRow] = await db
      .select({ value: count() })
      .from(complaints)
      .where(withScope(eq(complaints.status, "Diproses")));
    const [doneRow] = await db
      .select({ value: count() })
      .from(complaints)
      .where(withScope(eq(complaints.status, "Selesai")));
    const [allRow] = await db
      .select({ value: count() })
      .from(complaints)
      .where(categoryScope);

    return NextResponse.json({
      ok: true,
      data: {
        items,
        stats: {
          total: allRow?.value ?? 0,
          menunggu: waitingRow?.value ?? 0,
          diproses: processRow?.value ?? 0,
          selesai: doneRow?.value ?? 0,
        },
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
    });
  } catch (err) {
    console.error("GET /api/admin/complaints error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat daftar laporan admin." },
      { status: 500 }
    );
  }
}
