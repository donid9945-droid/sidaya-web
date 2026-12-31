import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { emergencyContacts } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import {
  emergencyContactSchema,
  normalizeWhatsappDigits,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, message: "Akses ditolak." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const numericId = Number.parseInt(id, 10);
    if (Number.isNaN(numericId) || numericId <= 0) {
      return NextResponse.json({ ok: false, message: "ID tidak valid." }, { status: 400 });
    }

    const raw = await req.json();
    const parsed = emergencyContactSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Input tidak valid." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const [updated] = await db
      .update(emergencyContacts)
      .set({
        name: input.name,
        roleLabel: input.roleLabel,
        category: input.category,
        phoneDisplay: input.phoneDisplay,
        whatsappNumber: normalizeWhatsappDigits(input.whatsappNumber),
        whatsappTemplate: input.whatsappTemplate,
        operatingHours: input.operatingHours,
        description: input.description || null,
        priorityOrder: input.priorityOrder ?? 10,
        isActive: input.isActive ?? true,
      })
      .where(eq(emergencyContacts.id, numericId))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { ok: false, message: "Kontak tidak ditemukan." },
        { status: 404 }
      );
    }

    revalidateTag("home-data");

    return NextResponse.json({
      ok: true,
      data: updated,
      message: "Kontak darurat berhasil diperbarui.",
    });
  } catch (err) {
    console.error("PATCH /api/admin/emergency-contacts/[id] error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memperbarui kontak darurat." },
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

  try {
    const { id } = await context.params;
    const numericId = Number.parseInt(id, 10);
    if (Number.isNaN(numericId) || numericId <= 0) {
      return NextResponse.json({ ok: false, message: "ID tidak valid." }, { status: 400 });
    }

    const [deleted] = await db
      .delete(emergencyContacts)
      .where(eq(emergencyContacts.id, numericId))
      .returning({ id: emergencyContacts.id });

    if (!deleted) {
      return NextResponse.json(
        { ok: false, message: "Kontak tidak ditemukan." },
        { status: 404 }
      );
    }

    revalidateTag("home-data");

    return NextResponse.json({
      ok: true,
      data: deleted,
      message: "Kontak darurat berhasil dihapus.",
    });
  } catch (err) {
    console.error("DELETE /api/admin/emergency-contacts/[id] error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal menghapus kontak darurat." },
      { status: 500 }
    );
  }
}
