import { NextResponse } from "next/server";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const adminKey = req.headers.get("x-admin-secret");
  if (!adminKey || adminKey !== process.env.ADMIN_SECRET) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await context.params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ error: "رقم الطلب غير صالح" }, { status: 400 });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const orderRes = await client.query(
      `UPDATE orders
       SET status = 'paid', verified_at = NOW()
       WHERE id = $1 AND status = 'pending_verification'
       RETURNING id, user_id, kind, credits`,
      [orderId]
    );

    if (orderRes.rowCount === 0) {
      await client.query("ROLLBACK");
      return NextResponse.json(
        { error: "الطلب غير موجود أو تم اعتماده مسبقاً" },
        { status: 409 }
      );
    }

    const order = orderRes.rows[0] as {
      id: number;
      user_id: number;
      kind: string;
      credits: number;
    };

    await client.query(
      `UPDATE users
       SET credits = credits + $1,
           plan = CASE WHEN $2 = 'plan' THEN 'premium' ELSE plan END
       WHERE id = $3`,
      [order.credits, order.kind, order.user_id]
    );

    await client.query(
      `INSERT INTO credit_logs (user_id, delta, reason)
       VALUES ($1, $2, $3)`,
      [order.user_id, order.credits, `shamcash_order_${order.id}`]
    );

    await client.query("COMMIT");
    return NextResponse.json({ ok: true, orderId: order.id });
  } catch {
    await client.query("ROLLBACK");
    return NextResponse.json({ error: "فشل اعتماد الطلب" }, { status: 500 });
  } finally {
    client.release();
  }
}
