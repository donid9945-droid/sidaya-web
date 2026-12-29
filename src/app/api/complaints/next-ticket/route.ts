import { NextResponse } from "next/server";
import { generateNextTicketCode } from "@/lib/ticket";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const nextTicket = await generateNextTicketCode(0);
    return NextResponse.json({ ok: true, data: { nextTicket } });
  } catch (err) {
    console.error("GET /api/complaints/next-ticket error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal membuat pratinjau nomor tiket." },
      { status: 500 }
    );
  }
}
