import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { getAdminSession, hashPassword, isSuperAdmin } from "@/lib/auth";
import { updateAdminUserSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, message: "Akses ditolak." }, { status: 401 });
  }
  if (!isSuperAdmin(session)) {
    return NextResponse.json(
      { ok: false, message: "Hanya superadmin yang dapat mengubah akun admin." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const numericId = Number.parseInt(id, 10);
    if (Number.isNaN(numericId) || numericId <= 0) {
      return NextResponse.json({ ok: false, message: "ID akun tidak valid." }, { status: 400 });
    }

    const raw = await req.json();
    const parsed = updateAdminUserSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Input tidak valid." },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select({ id: admins.id, username: admins.username })
      .from(admins)
      .where(eq(admins.id, numericId))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { ok: false, message: "Akun admin tidak ditemukan." },
        { status: 404 }
      );
    }

    if (existing.id === session.uid && parsed.data.role !== "superadmin") {
      return NextResponse.json(
        {
          ok: false,
          message: "Tidak dapat menurunkan peran akun superadmin yang sedang digunakan.",
        },
        { status: 400 }
      );
    }

    const normalizedCategory =
      parsed.data.role === "category_admin"
        ? parsed.data.assignedCategory || null
        : null;

    const updateValues: {
      displayName: string;
      role: string;
      assignedCategory: string | null;
      passwordHash?: string;
    } = {
      displayName: parsed.data.displayName,
      role: parsed.data.role,
      assignedCategory: normalizedCategory,
    };

    if (parsed.data.password && parsed.data.password.length >= 6) {
      updateValues.passwordHash = hashPassword(parsed.data.password);
    }

    const [updated] = await db
      .update(admins)
      .set(updateValues)
      .where(eq(admins.id, numericId))
      .returning({
        id: admins.id,
        username: admins.username,
        displayName: admins.displayName,
        role: admins.role,
        assignedCategory: admins.assignedCategory,
        createdAt: admins.createdAt,
      });

    return NextResponse.json({
      ok: true,
      data: updated,
      message: `Akun admin "${updated.username}" berhasil diperbarui.`,
    });
  } catch (err) {
    console.error("PATCH /api/admin/users/[id] error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memperbarui akun admin." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, message: "Akses ditolak." }, { status: 401 });
  }
  if (!isSuperAdmin(session)) {
    return NextResponse.json(
      { ok: false, message: "Hanya superadmin yang dapat menghapus akun admin." },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const numericId = Number.parseInt(id, 10);
    if (Number.isNaN(numericId) || numericId <= 0) {
      return NextResponse.json({ ok: false, message: "ID akun tidak valid." }, { status: 400 });
    }

    if (numericId === session.uid) {
      return NextResponse.json(
        { ok: false, message: "Tidak dapat menghapus akun yang sedang digunakan." },
        { status: 400 }
      );
    }

    const [deleted] = await db
      .delete(admins)
      .where(eq(admins.id, numericId))
      .returning({ id: admins.id, username: admins.username });

    if (!deleted) {
      return NextResponse.json(
        { ok: false, message: "Akun admin tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      data: deleted,
      message: `Akun admin "${deleted.username}" berhasil dihapus.`,
    });
  } catch (err) {
    console.error("DELETE /api/admin/users/[id] error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal menghapus akun admin." },
      { status: 500 }
    );
  }
}
