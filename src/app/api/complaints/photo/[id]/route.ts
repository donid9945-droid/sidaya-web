import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { complaints } from "@/db/schema";
import { canAccessCategory, getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numericId = Number.parseInt(id, 10);
    if (Number.isNaN(numericId) || numericId <= 0) {
      return new NextResponse("ID tidak valid", { status: 400 });
    }

    const [row] = await db
      .select({
        photoData: complaints.photoData,
        photoMime: complaints.photoMime,
        isPublic: complaints.isPublic,
        category: complaints.category,
      })
      .from(complaints)
      .where(eq(complaints.id, numericId))
      .limit(1);

    if (!row || !row.photoData) {
      return new NextResponse("Foto tidak ditemukan", { status: 404 });
    }

    if (!row.isPublic) {
      const session = await getAdminSession();
      if (!session || !canAccessCategory(session, row.category)) {
        return new NextResponse("Akses ditolak", { status: 403 });
      }
    }

    const commaIndex = row.photoData.indexOf(",");
    if (commaIndex === -1) {
      return new NextResponse("Format foto tidak valid", { status: 422 });
    }

    const header = row.photoData.slice(0, commaIndex);
    const base64 = row.photoData.slice(commaIndex + 1);
    const mimeMatch = /^data:(image\/[a-zA-Z0-9.+-]+);base64$/i.exec(header);
    const contentType = mimeMatch?.[1] || row.photoMime || "image/jpeg";
    const buffer = Buffer.from(base64, "base64");

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": row.isPublic
          ? "public, max-age=31536000, immutable"
          : "private, max-age=3600",
      },
    });
  } catch (err) {
    console.error("GET /api/complaints/photo/[id] error:", err);
    return new NextResponse("Gagal memuat foto", { status: 500 });
  }
}
