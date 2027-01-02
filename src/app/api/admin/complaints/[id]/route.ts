import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { complaintLogs, complaints } from "@/db/schema";
import { canAccessCategory, getAdminSession } from "@/lib/auth";
import { updateComplaintAdminSchema } from "@/lib/validation";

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
    const parsed = updateComplaintAdminSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Input tidak valid." },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select()
      .from(complaints)
      .where(eq(complaints.id, numericId))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { ok: false, message: "Laporan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (!canAccessCategory(session, existing.category)) {
      return NextResponse.json(
        { ok: false, message: "Anda tidak memiliki akses ke kategori laporan ini." },
        { status: 403 }
      );
    }

    const responseText = parsed.data.officialResponse.trim();
    const [updated] = await db
      .update(complaints)
      .set({
        status: parsed.data.status,
        officialResponse: responseText || existing.officialResponse,
        isPublic:
          typeof parsed.data.isPublic === "boolean"
            ? parsed.data.isPublic
            : existing.isPublic,
        updatedAt: new Date(),
      })
      .where(eq(complaints.id, numericId))
      .returning();

    await db.insert(complaintLogs).values({
      complaintId: numericId,
      status: parsed.data.status,
      note:
        responseText ||
        `Status laporan diperbarui menjadi ${parsed.data.status}.`,
      actor: session.displayName,
    });

    revalidateTag("home-data");

    return NextResponse.json({
      ok: true,
      data: updated,
      message: "Status dan tanggapan berhasil disimpan.",
    });
  } catch (err) {
    console.error("PATCH /api/admin/complaints/[id] error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memperbarui laporan." },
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

    const [existing] = await db
      .select({
        id: complaints.id,
        ticketCode: complaints.ticketCode,
        category: complaints.category,
      })
      .from(complaints)
      .where(eq(complaints.id, numericId))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { ok: false, message: "Laporan tidak ditemukan." },
        { status: 404 }
      );
    }

    if (!canAccessCategory(session, existing.category)) {
      return NextResponse.json(
        { ok: false, message: "Anda tidak memiliki akses ke kategori laporan ini." },
        { status: 403 }
      );
    }

    const [deleted] = await db
      .delete(complaints)
      .where(eq(complaints.id, numericId))
      .returning({ id: complaints.id, ticketCode: complaints.ticketCode });

    if (!deleted) {
      return NextResponse.json(
        { ok: false, message: "Laporan tidak ditemukan." },
        { status: 404 }
      );
    }

    revalidateTag("home-data");

    return NextResponse.json({
      ok: true,
      data: deleted,
      message: `Laporan ${deleted.ticketCode} berhasil dihapus.`,
    });
  } catch (err) {
    console.error("DELETE /api/admin/complaints/[id] error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal menghapus laporan." },
      { status: 500 }
    );
  }
}
