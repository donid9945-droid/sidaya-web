import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, ilike, isNotNull, or, sql, SQL } from "drizzle-orm";
import { db } from "@/db";
import { complaints } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = (searchParams.get("category") || "").trim();
    const status = (searchParams.get("status") || "").trim();
    const q = (searchParams.get("q") || "").trim();

    const conditions: SQL[] = [
      eq(complaints.isPublic, true),
      isNotNull(complaints.latitude),
      isNotNull(complaints.longitude),
    ];

    if (category && category !== "Semua") {
      conditions.push(eq(complaints.category, category));
    }
    if (status && status !== "Semua") {
      conditions.push(eq(complaints.status, status));
    }
    if (q) {
      const pattern = `%${q}%`;
      const cond = or(
        ilike(complaints.ticketCode, pattern),
        ilike(complaints.title, pattern),
        ilike(complaints.description, pattern),
        ilike(complaints.locationText, pattern)
      );
      if (cond) conditions.push(cond);
    }

    const items = await db
      .select({
        id: complaints.id,
        ticketCode: complaints.ticketCode,
        category: complaints.category,
        title: complaints.title,
        locationText: complaints.locationText,
        latitude: complaints.latitude,
        longitude: complaints.longitude,
        status: complaints.status,
        reporterName: complaints.reporterName,
        isAnonymous: complaints.isAnonymous,
        hasPhoto: sql<boolean>`${complaints.photoData} is not null`,
        createdAt: complaints.createdAt,
      })
      .from(complaints)
      .where(and(...conditions))
      .orderBy(desc(complaints.createdAt))
      .limit(200);

    const mappedItems = items.map((item) => ({
      ...item,
      photoUrl: item.hasPhoto ? `/api/complaints/photo/${item.id}` : null,
    }));

    return NextResponse.json({
      ok: true,
      data: { items: mappedItems },
    });
  } catch (err) {
    console.error("GET /api/complaints/map error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat data peta sebaran." },
      { status: 500 }
    );
  }
}
