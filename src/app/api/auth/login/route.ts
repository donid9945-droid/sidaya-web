import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import {
  SESSION_COOKIE_NAME,
  isValidAdminRole,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, message: parsed.error.issues[0]?.message || "Input tidak valid." },
        { status: 400 }
      );
    }

    const { username, password } = parsed.data;
    const [user] = await db
      .select()
      .from(admins)
      .where(eq(admins.username, username))
      .limit(1);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { ok: false, message: "Username atau kata sandi salah." },
        { status: 401 }
      );
    }

    if (!isValidAdminRole(user.role)) {
      return NextResponse.json(
        { ok: false, message: "Peran akun tidak valid. Hubungi superadmin." },
        { status: 403 }
      );
    }

    const assignedCategory =
      user.role === "category_admin" ? user.assignedCategory || null : null;

    if (user.role === "category_admin" && !assignedCategory) {
      return NextResponse.json(
        {
          ok: false,
          message: "Akun admin kategori belum memiliki kategori tugas.",
        },
        { status: 403 }
      );
    }

    const token = signSessionToken({
      uid: user.id,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
      assignedCategory,
    });

    const res = NextResponse.json({
      ok: true,
      data: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        assignedCategory,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json(
      { ok: false, message: "Gagal memproses login." },
      { status: 500 }
    );
  }
}
