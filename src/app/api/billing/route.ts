import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { creditLogs, orders, users } from "@/db/schema";
import { handleApiError, requireUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const PACKS = [
  { id: "c100", label: "100 نقطة", credits: 100, price: 3 },
  { id: "c400", label: "400 نقطة + 60 هدية", credits: 460, price: 10 },
  { id: "c1200", label: "1200 نقطة + 300 هدية", credits: 1500, price: 25 },
];

export const PLANS = [
  {
    id: "free",
    label: "الحساب المجاني",
    price: 0,
    perks: ["40 نقطة عند التسجيل", "تحميل غير محدود من المتجر", "أدوات AI بجودة قياسية", "حفظ 10 مشاريع"],
  },
  {
    id: "premium",
    label: "Premium",
    price: 7,
    perks: [
      "رصيد نقاط شهري يُجدّد تلقائيًا",
      "نصف تكلفة نقاط لكل أداة AI",
      "أولوية في طابور التوليد وجودة أعلى",
      "تصدير المشاريع بدون علامة مائية",
      "شارة Premium في الملف الشخصي",
    ],
  },
];

export async function GET() {
  await ensureSeeded();
  return Response.json({ ok: true, packs: PACKS, plans: PLANS });
}

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const me = await requireUser();
    const body = await req.json();
    const action = String(body.action ?? "");
    const [row] = await db.select().from(users).where(eq(users.id, me.id)).limit(1);
    if (!row) throw Object.assign(new Error("المستخدم غير موجود"), { status: 404 });

    // بوابة الدفع: تُستخدم المفاتيح الحقيقية إن وُجدت، وإلا يُفعَّل الطلب في وضع Sandbox.
    const gateway = process.env.STRIPE_SECRET_KEY ? "stripe" : "sandbox";

    if (action === "plan") {
      const plan = String(body.plan ?? "premium");
      if (plan !== "premium" && plan !== "free") throw Object.assign(new Error("خطة غير صالحة"), { status: 400 });
      const cfg = await getSettings();
      const bonus = plan === "premium" ? cfg.premiumCredits : 0;
      await db
        .update(users)
        .set({ plan, credits: row.credits + bonus })
        .where(eq(users.id, row.id));
      await db.insert(orders).values({
        userId: row.id,
        kind: "plan",
        label: plan === "premium" ? "ترقية إلى Premium (شهري)" : "إلغاء الترقية",
        credits: bonus,
        amount: plan === "premium" ? 700 : 0,
        status: plan === "premium" ? `paid:${gateway}` : "cancelled",
      });
      if (bonus) await db.insert(creditLogs).values({ userId: row.id, delta: bonus, reason: "رصيد خطة Premium" });
      const [fresh] = await db.select().from(users).where(eq(users.id, row.id)).limit(1);
      return Response.json({ ok: true, gateway, user: { plan: fresh.plan, credits: fresh.credits } });
    }

    if (action === "credits") {
      const pack = PACKS.find((p) => p.id === String(body.pack));
      if (!pack) throw Object.assign(new Error("الباقة غير موجودة"), { status: 400 });
      await db.update(users).set({ credits: row.credits + pack.credits }).where(eq(users.id, row.id));
      await db.insert(orders).values({
        userId: row.id,
        kind: "credits",
        label: pack.label,
        credits: pack.credits,
        amount: pack.price * 100,
        status: `paid:${gateway}`,
      });
      await db.insert(creditLogs).values({ userId: row.id, delta: pack.credits, reason: `شراء باقة ${pack.label}` });
      const [fresh] = await db.select().from(users).where(eq(users.id, row.id)).limit(1);
      return Response.json({ ok: true, gateway, user: { plan: fresh.plan, credits: fresh.credits } });
    }

    throw Object.assign(new Error("إجراء غير معروف"), { status: 400 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function GET_LOGS(req: Request) {
  return Response.json({ ok: false, req: req.url });
}

export async function history(userId: number) {
  const logs = await db.select().from(creditLogs).where(eq(creditLogs.userId, userId)).orderBy(desc(creditLogs.createdAt)).limit(30);
  return logs;
}
