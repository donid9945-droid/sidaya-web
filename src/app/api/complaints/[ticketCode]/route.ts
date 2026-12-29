import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { complaintLogs, complaints } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ ticketCode: string }> }
) {
  try {
    const { ticketCode } = await context.params;
    const normalized = decodeURIComponent(ticketCode || "").trim().toUpperCase();

    if (!normalized) {
      return NextResponse.json(
        { ok: false, message: "Nomor tiket tidak valid." },
        { status: 400 }
      );
    }

    const [item] = await db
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
        photoData: complaints.photoData,
        photoMime: complaints.photoMime,
        status: complaints.status,
        officialResponse: complaints.officialResponse,
        isPublic: complaints.isPublic,
        createdAt: complaints.createdAt,
        updatedAt: complaints.updatedAt,
      })
      .from(complaints)
      .where(eq(complaints.ticketCode, normalized))
      .limit(1);

    if (!item) {
      return NextResponse.json(
        { ok: false, message: `Laporan dengan nomor tiket ${normalized} tidak ditemukan.` },
        { status: 404 }
      );
    }

    const logs = await db
      .select({
        id: complaintLogs.id,
        status: complaintLogs.status,
        note: complaintLogs.note,
        actor: complaintLogs.actor,
        createdAt: complaintLogs.createdAt,
      })
      .from(complaintLogs)
      .where(eq(complaintLogs.complaintId, item.id))
      .orderBy(asc(complaintLogs.createdAt));

    return NextResponse.json({
      ok: true,
      data: {
        complaint: item,
        logs,
      },
    });
  } catch (err) {
    console.error("GET /api/complaints/[ticketCode] error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat detail laporan." },
      { status: 500 }
    );
  }
}
