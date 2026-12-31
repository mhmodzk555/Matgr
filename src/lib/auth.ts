import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, type UserRow } from "@/db/schema";

export const COOKIE_NAME = "gv_session";
export const SESSION_DAYS = 30;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export type PublicUser = {
  id: number;
  email: string;
  username: string;
  role: string;
  plan: string;
  credits: number;
  avatarColor: string;
  bio: string;
  createdAt: string;
};

export function toPublicUser(u: UserRow): PublicUser {
  return {
    id: u.id,
    email: u.email,
    username: u.username,
    role: u.role,
    plan: u.plan,
    credits: u.credits,
    avatarColor: u.avatarColor,
    bio: u.bio,
    createdAt: u.createdAt.toISOString(),
  };
}

export async function createSession(userId: number): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  await db.insert(sessions).values({ token, userId, expiresAt });
  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  return token;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.token, token));
  jar.set(COOKIE_NAME, "", { path: "/", expires: new Date(0) });
}

export async function getCurrentUserRow(): Promise<UserRow | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const rows = await db
    .select({ user: users, session: sessions })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (row.user.banned) return null;
  return row.user;
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const u = await getCurrentUserRow();
  return u ? toPublicUser(u) : null;
}

export async function requireUser(): Promise<PublicUser> {
  const u = await getCurrentUser();
  if (!u) throw new ApiError(401, "يجب تسجيل الدخول أولاً");
  return u;
}

export async function requireAdmin(): Promise<PublicUser> {
  const u = await requireUser();
  if (u.role !== "admin") throw new ApiError(403, "صلاحيات المدير مطلوبة");
  return u;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function handleApiError(err: unknown) {
  if (err instanceof ApiError) {
    return Response.json({ ok: false, error: err.message }, { status: err.status });
  }
  const message = err instanceof Error ? err.message : "خطأ غير متوقع";
  return Response.json({ ok: false, error: message }, { status: 500 });
}
