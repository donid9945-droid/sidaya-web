import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { emergencyContacts } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import {
  emergencyContactSchema,
  normalizeWhatsappDigits,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, message: "Akses ditolak." }, { status: 401 });
  }

  try {
    const items = await db
      .select()
      .from(emergencyContacts)
      .orderBy(asc(emergencyContacts.priorityOrder), asc(emergencyContacts.name));
    return NextResponse.json({ ok: true, data: { items } });
  } catch (err) {
    console.error("GET /api/admin/emergency-contacts error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memuat kontak darurat." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, message: "Akses ditolak." }, { status: 401 });
  }

  try {
    const raw = await req.json();
    const parsed = emergencyContactSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Input tidak valid." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const [created] = await db
      .insert(emergencyContacts)
      .values({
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
      .returning();

    revalidateTag("home-data");

    return NextResponse.json(
      { ok: true, data: created, message: "Kontak darurat berhasil ditambahkan." },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/emergency-contacts error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal menambah kontak darurat." },
      { status: 500 }
    );
  }
}
