import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: true, data: { authenticated: false } });
  }
  return NextResponse.json({
    ok: true,
    data: {
      authenticated: true,
      user: {
        username: session.username,
        displayName: session.displayName,
      },
    },
  });
}
