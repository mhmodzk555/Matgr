import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  destroySession,
  getCurrentUser,
  handleApiError,
  hashPassword,
  toPublicUser,
  verifyPassword,
} from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COLORS = ["#7c3aed", "#22d3ee", "#e0339a", "#38bdf8", "#a855f7", "#f5b544"];

export async function POST(_req: Request, ctx: { params: Promise<{ action: string }> }) {
  try {
    await ensureSeeded();
    const { action } = await ctx.params;
    const body = await _req.json().catch(() => ({}));

    if (action === "register") {
      const email = String(body.email ?? "").trim().toLowerCase();
      const username = String(body.username ?? "").trim();
      const password = String(body.password ?? "");
      if (!emailRe.test(email)) throw Object.assign(new Error("البريد الإلكتروني غير صحيح"), { status: 400 });
      if (username.length < 3) throw Object.assign(new Error("اسم المستخدم يجب أن يكون 3 أحرف على الأقل"), { status: 400 });
      if (password.length < 6) throw Object.assign(new Error("كلمة المرور يجب أن تكون 6 أحرف على الأقل"), { status: 400 });
      const exists = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (exists.length) throw Object.assign(new Error("هذا البريد مسجّل بالفعل"), { status: 409 });

      const cfg = await getSettings();
      const [user] = await db
        .insert(users)
        .values({
          email,
          username,
          passwordHash: hashPassword(password),
          avatarColor: COLORS[Math.floor(Math.random() * COLORS.length)],
          credits: cfg.signupCredits,
          bio: "لاعب جديد في GameVerse AI",
        })
        .returning();
      await createSession(user.id);
      return Response.json({ ok: true, user: toPublicUser(user), bonus: cfg.signupCredits });
    }

    if (action === "login") {
      const email = String(body.email ?? "").trim().toLowerCase();
      const password = String(body.password ?? "");
      const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
      const user = rows[0];
      if (!user || !verifyPassword(password, user.passwordHash))
        throw Object.assign(new Error("بيانات الدخول غير صحيحة"), { status: 401 });
      if (user.banned) throw Object.assign(new Error("هذا الحساب موقوف"), { status: 403 });
      await createSession(user.id);
      return Response.json({ ok: true, user: toPublicUser(user) });
    }

    if (action === "logout") {
      await destroySession();
      return Response.json({ ok: true });
    }

    throw Object.assign(new Error("إجراء غير معروف"), { status: 404 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function GET(_req: Request, ctx: { params: Promise<{ action: string }> }) {
  try {
    await ensureSeeded();
    const { action } = await ctx.params;
    if (action !== "me") throw Object.assign(new Error("إجراء غير معروف"), { status: 404 });
    const user = await getCurrentUser();
    return Response.json({ ok: true, user });
  } catch (err) {
    return handleApiError(err);
  }
}
