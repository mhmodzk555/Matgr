import { NextResponse } from "next/server";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const PACKAGES: Record<string, { kind: "credits" | "plan"; label: string; credits: number; amount: number }> = {
  credits_100: { kind: "credits", label: "100 نقطة", credits: 100, amount: 3 },
  credits_460: { kind: "credits", label: "460 نقطة", credits: 460, amount: 10 },
  credits_1500: { kind: "credits", label: "1500 نقطة", credits: 1500, amount: 25 },
  plan_premium: { kind: "plan", label: "ترقية إلى Premium (شهري)", credits: 500, amount: 7 },
};

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, packageKey, referenceCode, proofUrl } = body ?? {};

    const pkg = PACKAGES[packageKey];
    if (!userId || !pkg || !referenceCode?.trim()) {
      return NextResponse.json({ error: "بيانات الطلب غير مكتملة" }, { status: 400 });
    }

    const { rows } = await pool.query(
      `INSERT INTO orders (user_id, kind, label, credits, amount, status, payment_method, reference_code, proof_url)
       VALUES ($1, $2, $3, $4, $5, 'pending_verification', 'shamcash', $6, $7)
       RETURNING id, status, created_at`,
      [userId, pkg.kind, pkg.label, pkg.credits, pkg.amount, referenceCode.trim(), proofUrl?.trim() || null]
    );

    return NextResponse.json({ ok: true, order: rows[0] });
  } catch (err: any) {
    if (err?.code === "23505") {
      return NextResponse.json({ error: "رقم العملية مستخدم مسبقاً" }, { status: 409 });
    }
    return NextResponse.json({ error: "تعذر تسجيل الطلب" }, { status: 500 });
  }
}
