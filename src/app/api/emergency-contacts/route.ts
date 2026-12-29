import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq, ilike, or, SQL } from "drizzle-orm";
import { db } from "@/db";
import { emergencyContacts } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = (searchParams.get("category") || "").trim();
    const q = (searchParams.get("q") || "").trim();

    const conditions: SQL[] = [eq(emergencyContacts.isActive, true)];
    if (category && category !== "Semua") {
      conditions.push(eq(emergencyContacts.category, category));
    }
    if (q) {
      const pattern = `%${q}%`;
      const cond = or(
        ilike(emergencyContacts.name, pattern),
        ilike(emergencyContacts.roleLabel, pattern),
        ilike(emergencyContacts.description, pattern)
      );
      if (cond) conditions.push(cond);
    }

    const items = await db
      .select()
      .from(emergencyContacts)
      .where(and(...conditions))
      .orderBy(asc(emergencyContacts.priorityOrder), asc(emergencyContacts.name));

    return NextResponse.json({ ok: true, data: { items } });
  } catch (err) {
    console.error("GET /api/emergency-contacts error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat daftar kontak darurat." },
      { status: 500 }
    );
  }
}
