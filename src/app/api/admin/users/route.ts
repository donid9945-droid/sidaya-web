import { NextRequest, NextResponse } from "next/server";
import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { getAdminSession, hashPassword, isSuperAdmin } from "@/lib/auth";
import { createAdminUserSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, message: "Akses ditolak." }, { status: 401 });
  }
  if (!isSuperAdmin(session)) {
    return NextResponse.json(
      { ok: false, message: "Hanya superadmin yang dapat mengelola akun admin." },
      { status: 403 }
    );
  }

  try {
    const items = await db
      .select({
        id: admins.id,
        username: admins.username,
        displayName: admins.displayName,
        role: admins.role,
        assignedCategory: admins.assignedCategory,
        createdAt: admins.createdAt,
      })
      .from(admins)
      .orderBy(asc(admins.id));

    return NextResponse.json({ ok: true, data: { items } });
  } catch (err) {
    console.error("GET /api/admin/users error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat daftar akun admin." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, message: "Akses ditolak." }, { status: 401 });
  }
  if (!isSuperAdmin(session)) {
    return NextResponse.json(
      { ok: false, message: "Hanya superadmin yang dapat menambahkan akun admin." },
      { status: 403 }
    );
  }

  try {
    const raw = await req.json();
    const parsed = createAdminUserSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Input tidak valid." },
        { status: 400 }
      );
    }

    const { username, displayName, password, role, assignedCategory } = parsed.data;

    const [existing] = await db
      .select({ id: admins.id })
      .from(admins)
      .where(sql`lower(${admins.username}) = lower(${username})`)
      .limit(1);

    if (existing) {
      return NextResponse.json(
        { ok: false, message: `Username "${username}" sudah digunakan.` },
        { status: 409 }
      );
    }

    const normalizedCategory =
      role === "category_admin" ? assignedCategory || null : null;

    const [created] = await db
      .insert(admins)
      .values({
        username,
        displayName,
        passwordHash: hashPassword(password),
        role,
        assignedCategory: normalizedCategory,
      })
      .returning({
        id: admins.id,
        username: admins.username,
        displayName: admins.displayName,
        role: admins.role,
        assignedCategory: admins.assignedCategory,
        createdAt: admins.createdAt,
      });

    return NextResponse.json(
      {
        ok: true,
        data: created,
        message: `Akun admin "${created.username}" berhasil dibuat.`,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/users error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal membuat akun admin." },
      { status: 500 }
    );
  }
}
