import { like, sql } from "drizzle-orm";
import { db } from "@/db";
import { complaints } from "@/db/schema";

export function getCurrentTicketPrefix(): string {
  const now = new Date();
  const wib = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  }).format(now);
  const [year, month] = wib.split("-");
  return `SID-${year}${month}-`;
}

/**
 * Menghasilkan nomor tiket sekuensial berbasis MAX + 1 pada periode bulan berjalan.
 * Kebal terhadap penghapusan baris dan aman dari tabrakan dengan retry unique constraint.
 */
export async function generateNextTicketCode(offset = 0): Promise<string> {
  const prefix = getCurrentTicketPrefix();
  const rows = await db
    .select({ ticketCode: complaints.ticketCode })
    .from(complaints)
    .where(like(complaints.ticketCode, `${prefix}%`))
    .orderBy(sql`${complaints.ticketCode} DESC`)
    .limit(10);

  let maxNum = 0;
  for (const row of rows) {
    const suffix = row.ticketCode.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (!Number.isNaN(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }

  const next = maxNum + 1 + offset;
  return `${prefix}${String(next).padStart(3, "0")}`;
}
