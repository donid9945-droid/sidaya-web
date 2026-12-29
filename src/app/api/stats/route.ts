import { NextResponse } from "next/server";
import { and, count, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { complaints, emergencyContacts } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [totalRow] = await db
      .select({ value: count() })
      .from(complaints)
      .where(eq(complaints.isPublic, true));

    const [waitingRow] = await db
      .select({ value: count() })
      .from(complaints)
      .where(
        and(eq(complaints.isPublic, true), eq(complaints.status, "Menunggu"))
      );

    const [processRow] = await db
      .select({ value: count() })
      .from(complaints)
      .where(
        and(eq(complaints.isPublic, true), eq(complaints.status, "Diproses"))
      );

    const [doneRow] = await db
      .select({ value: count() })
      .from(complaints)
      .where(
        and(eq(complaints.isPublic, true), eq(complaints.status, "Selesai"))
      );

    const [mappedRow] = await db
      .select({ value: count() })
      .from(complaints)
      .where(
        and(
          eq(complaints.isPublic, true),
          isNotNull(complaints.latitude),
          isNotNull(complaints.longitude)
        )
      );

    const [contactRow] = await db
      .select({ value: count() })
      .from(emergencyContacts)
      .where(eq(emergencyContacts.isActive, true));

    return NextResponse.json({
      ok: true,
      data: {
        total: totalRow?.value ?? 0,
        menunggu: waitingRow?.value ?? 0,
        diproses: processRow?.value ?? 0,
        selesai: doneRow?.value ?? 0,
        terpetakan: mappedRow?.value ?? 0,
        kontakDarurat: contactRow?.value ?? 0,
      },
    });
  } catch (err) {
    console.error("GET /api/stats error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat ringkasan statistik." },
      { status: 500 }
    );
  }
}
