import crypto from "crypto";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { admins } from "@/db/schema";

export const SESSION_COOKIE_NAME = "sidaya_session";

export type AdminRole = "superadmin" | "category_admin";

function getSessionSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.DATABASE_URL ||
    "sidaya-local-dev-secret-change-in-production"
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export interface SessionPayload {
  uid: number;
  username: string;
  displayName: string;
  role: AdminRole;
  assignedCategory: string | null;
  exp: number;
}

export function isValidAdminRole(raw: string | null | undefined): raw is AdminRole {
  return raw === "superadmin" || raw === "category_admin";
}

export function isSuperAdmin(session: Pick<SessionPayload, "role">): boolean {
  return session.role === "superadmin";
}

export function canAccessCategory(
  session: Pick<SessionPayload, "role" | "assignedCategory">,
  category: string
): boolean {
  if (session.role === "superadmin") return true;
  return Boolean(session.assignedCategory && session.assignedCategory === category);
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const data: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 hari
  };
  const encoded = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    if (typeof parsed.uid !== "number" || !Number.isInteger(parsed.uid)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const verified = verifySessionToken(token);
  if (!verified) return null;

  try {
    const [row] = await db
      .select({
        id: admins.id,
        username: admins.username,
        displayName: admins.displayName,
        role: admins.role,
        assignedCategory: admins.assignedCategory,
      })
      .from(admins)
      .where(eq(admins.id, verified.uid))
      .limit(1);

    if (!row || !isValidAdminRole(row.role)) return null;

    return {
      uid: row.id,
      username: row.username,
      displayName: row.displayName,
      role: row.role,
      assignedCategory:
        row.role === "category_admin" ? row.assignedCategory || null : null,
      exp: verified.exp,
    };
  } catch (err) {
    console.error("getAdminSession lookup error:", err);
    return null;
  }
}
