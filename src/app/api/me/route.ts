import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { creditLogs, downloads, favorites, games, orders, projects, ratings } from "@/db/schema";
import { getCurrentUser, handleApiError } from "@/lib/auth";
import { mapGame } from "@/lib/data";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

/** كل ما يخص المستخدم الحالي: مفضلة، سجل تحميلات، تقييمات، مشاريع، نقاط، طلبات */
export async function GET() {
  try {
    await ensureSeeded();
    const user = await getCurrentUser();
    if (!user) return Response.json({ ok: true, guest: true });

    const [favs, dls, rats, projs, logs, ords] = await Promise.all([
      db.select().from(favorites).where(eq(favorites.userId, user.id)).orderBy(desc(favorites.createdAt)),
      db.select().from(downloads).where(eq(downloads.userId, user.id)).orderBy(desc(downloads.createdAt)).limit(60),
      db.select().from(ratings).where(eq(ratings.userId, user.id)).orderBy(desc(ratings.createdAt)),
      db.select().from(projects).where(eq(projects.userId, user.id)).orderBy(desc(projects.createdAt)).limit(60),
      db.select().from(creditLogs).where(eq(creditLogs.userId, user.id)).orderBy(desc(creditLogs.createdAt)).limit(30),
      db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt)).limit(20),
    ]);

    const ids = Array.from(new Set([...favs.map((f) => f.gameId), ...dls.map((d) => d.gameId), ...rats.map((r) => r.gameId)]));
    const rows = ids.length ? await db.select().from(games).where(inArray(games.id, ids)) : [];
    const byId = new Map(rows.map((r) => [r.id, mapGame(r)]));

    return Response.json({
      ok: true,
      user,
      favorites: favs.map((f) => ({ at: f.createdAt.toISOString(), game: byId.get(f.gameId) ?? null })).filter((x) => x.game),
      downloads: dls.map((d) => ({ at: d.createdAt.toISOString(), game: byId.get(d.gameId) ?? null })).filter((x) => x.game),
      ratings: rats.map((r) => ({ at: r.createdAt.toISOString(), value: r.value, comment: r.comment, game: byId.get(r.gameId) ?? null })).filter((x) => x.game),
      projects: projs.map((p) => ({
        id: p.id,
        kind: p.kind,
        title: p.title,
        prompt: p.prompt,
        engine: p.engine,
        config: p.config,
        code: p.code,
        createdAt: p.createdAt.toISOString(),
      })),
      creditLogs: logs.map((l) => ({ id: l.id, delta: l.delta, reason: l.reason, at: l.createdAt.toISOString() })),
      orders: ords.map((o) => ({ id: o.id, kind: o.kind, label: o.label, credits: o.credits, amount: o.amount, status: o.status, at: o.createdAt.toISOString() })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
