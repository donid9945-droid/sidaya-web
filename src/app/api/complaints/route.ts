import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { and, count, desc, eq, ilike, or, sql, SQL } from "drizzle-orm";
import { db } from "@/db";
import { complaintLogs, complaints } from "@/db/schema";
import { createComplaintSchema } from "@/lib/validation";
import { formatCategoryLabel } from "@/lib/constants";
import { generateNextTicketCode } from "@/lib/ticket";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim();
    const category = (searchParams.get("category") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(searchParams.get("limit") || "9", 10) || 9)
    );
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [eq(complaints.isPublic, true)];

    if (category && category !== "Semua") {
      conditions.push(eq(complaints.category, category));
    }
    if (status && status !== "Semua") {
      conditions.push(eq(complaints.status, status));
    }
    if (q) {
      const pattern = `%${q}%`;
      const searchCond = or(
        ilike(complaints.ticketCode, pattern),
        ilike(complaints.title, pattern),
        ilike(complaints.description, pattern),
        ilike(complaints.locationText, pattern),
        ilike(complaints.category, pattern)
      );
      if (searchCond) conditions.push(searchCond);
    }

    const whereClause = and(...conditions);

    const [{ value: total }] = await db
      .select({ value: count() })
      .from(complaints)
      .where(whereClause);

    const items = await db
      .select({
        id: complaints.id,
        ticketCode: complaints.ticketCode,
        category: complaints.category,
        title: complaints.title,
        description: complaints.description,
        reporterName: complaints.reporterName,
        isAnonymous: complaints.isAnonymous,
        locationText: complaints.locationText,
        latitude: complaints.latitude,
        longitude: complaints.longitude,
        hasPhoto: sql<boolean>`${complaints.photoData} is not null`,
        status: complaints.status,
        officialResponse: complaints.officialResponse,
        createdAt: complaints.createdAt,
        updatedAt: complaints.updatedAt,
      })
      .from(complaints)
      .where(whereClause)
      .orderBy(desc(complaints.createdAt))
      .limit(limit)
      .offset(offset);

    const mappedItems = items.map((item) => ({
      ...item,
      photoUrl: item.hasPhoto ? `/api/complaints/photo/${item.id}` : null,
    }));

    return NextResponse.json({
      ok: true,
      data: {
        items: mappedItems,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
    });
  } catch (err) {
    console.error("GET /api/complaints error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat daftar pengaduan." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = createComplaintSchema.safeParse(raw);

    if (!parsed.success) {
      const firstErr = parsed.error.issues[0]?.message || "Data pengaduan tidak valid.";
      return NextResponse.json({ ok: false, message: firstErr }, { status: 400 });
    }

    const input = parsed.data;
    const finalTitle = (input.title || "").trim() || formatCategoryLabel(input.category);
    const finalName = input.isAnonymous
      ? "Anonim"
      : (input.reporterName || "").trim() || "Warga";

    const cleanPhone = (input.reporterPhone || "").trim() || null;
    const cleanPhoto = input.photoData && input.photoData.length > 0 ? input.photoData : null;
    const cleanMime = cleanPhoto ? input.photoMime || "image/jpeg" : null;

    // Anti-tabrakan penomoran tiket dengan retry jika ada race condition UNIQUE
    let created: { id: number; ticketCode: string; status: string; createdAt: Date } | null =
      null;
    let lastError: unknown = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      const ticketCode = await generateNextTicketCode(attempt);
      try {
        const [row] = await db
          .insert(complaints)
          .values({
            ticketCode,
            category: input.category,
            title: finalTitle,
            description: input.description,
            reporterName: finalName,
            reporterPhone: cleanPhone,
            isAnonymous: input.isAnonymous,
            locationText: input.locationText,
            latitude: typeof input.latitude === "number" ? input.latitude : null,
            longitude: typeof input.longitude === "number" ? input.longitude : null,
            photoData: cleanPhoto,
            photoMime: cleanMime,
            status: "Menunggu",
            isPublic: input.isPublic ?? true,
          })
          .returning({
            id: complaints.id,
            ticketCode: complaints.ticketCode,
            status: complaints.status,
            createdAt: complaints.createdAt,
          });
        created = row;
        break;
      } catch (insertErr: unknown) {
        lastError = insertErr;
        const msg = String((insertErr as { message?: string })?.message || "");
        const code = (insertErr as { code?: string })?.code;
        if (code === "23505" || msg.includes("duplicate key") || msg.includes("unique")) {
          continue;
        }
        throw insertErr;
      }
    }

    if (!created) {
      console.error("Failed to assign unique ticket code:", lastError);
      return NextResponse.json(
        { ok: false, message: "Server sedang sibuk. Silakan coba kirim ulang." },
        { status: 409 }
      );
    }

    await db.insert(complaintLogs).values({
      complaintId: created.id,
      status: "Menunggu",
      note: "Laporan berhasil diterima oleh sistem SIDAYA dan menunggu verifikasi aparatur desa.",
      actor: "Sistem SIDAYA",
    });

    revalidateTag("home-data");

    return NextResponse.json(
      {
        ok: true,
        data: {
          ticketCode: created.ticketCode,
          status: created.status,
          createdAt: created.createdAt,
        },
        message: "Pengaduan Anda berhasil dikirim.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/complaints error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal menyimpan pengaduan. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
