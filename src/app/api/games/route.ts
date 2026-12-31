import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { downloads, favorites, games, ratings, users } from "@/db/schema";
import { getCurrentUser, handleApiError, requireUser } from "@/lib/auth";
import { mapGame, userGameMeta } from "@/lib/data";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await ensureSeeded();
    const url = new URL(req.url);

    // مراجعات عنصر معيّن (اجتماعي: اسم المقيّم وتعليقه ووقته)
    const ratingsFor = Number(url.searchParams.get("ratingsFor") ?? 0);
    if (ratingsFor) {
      const rows = await db
        .select({
          id: ratings.id,
          username: users.username,
          avatarColor: users.avatarColor,
          value: ratings.value,
          comment: ratings.comment,
          at: ratings.createdAt,
        })
        .from(ratings)
        .innerJoin(users, eq(users.id, ratings.userId))
        .where(eq(ratings.gameId, ratingsFor))
        .orderBy(desc(ratings.createdAt))
        .limit(20);
      return Response.json({
        ok: true,
        reviews: rows.map((r) => ({
          id: r.id,
          username: r.username,
          avatarColor: r.avatarColor,
          value: r.value,
          comment: r.comment,
          at: r.at.toISOString(),
        })),
      });
    }

    const platforms = url.searchParams.get("platform")?.split(",").filter(Boolean);
    const category = url.searchParams.get("category") ?? undefined;
    const q = url.searchParams.get("q") ?? undefined;
    const sort = (url.searchParams.get("sort") ?? "new") as "new" | "top" | "rating" | "size";
    const user = await getCurrentUser();

    const where: ReturnType<typeof eq>[] = [];
    if (platforms?.length) where.push(inArray(games.platform, platforms));
    if (category && category !== "الكل") where.push(eq(games.category, category));

    const order =
      sort === "top" ? desc(games.downloads) : sort === "size" ? desc(games.sizeMb) : desc(games.createdAt);
    let rows = await db
      .select()
      .from(games)
      .where(where.length ? and(...where) : undefined)
      .orderBy(order)
      .limit(200);

    if (q?.trim()) {
      const term = q.trim().toLowerCase();
      rows = rows.filter(
        (g) =>
          g.title.toLowerCase().includes(term) ||
          g.titleEn.toLowerCase().includes(term) ||
          g.category.includes(term) ||
          g.developer.toLowerCase().includes(term) ||
          g.tags.some((tg) => String(tg).toLowerCase().includes(term)),
      );
    }

    const meta = await userGameMeta(user?.id ?? null, rows.map((g) => g.id));
    return Response.json({
      ok: true,
      items: rows.map((g) => mapGame(g, meta.ratings.get(g.id) ?? null, meta.favs.has(g.id))),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

/** إجراءات على عنصر: تحميل / تقييم / مفضلة */
export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const body = await req.json();
    const action = String(body.action ?? "");
    const gameId = Number(body.gameId ?? 0);
    if (!gameId) throw Object.assign(new Error("معرّف العنصر مطلوب"), { status: 400 });

    const rows = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
    const game = rows[0];
    if (!game) throw Object.assign(new Error("العنصر غير موجود"), { status: 404 });

    const user = await getCurrentUser();

    if (action === "download") {
      await db.update(games).set({ downloads: game.downloads + 1 }).where(eq(games.id, gameId));
      if (user) await db.insert(downloads).values({ userId: user.id, gameId });
      return Response.json({
        ok: true,
        downloadUrl: game.downloadUrl,
        apkUrl: game.apkUrl,
        downloads: game.downloads + 1,
      });
    }

    if (action === "rate") {
      if (!user) throw Object.assign(new Error("يجب تسجيل الدخول للتقييم"), { status: 401 });
      const value = Math.max(1, Math.min(5, Math.round(Number(body.value ?? 5))));
      const comment = String(body.comment ?? "").slice(0, 400);
      const prev = await db
        .select()
        .from(ratings)
        .where(and(eq(ratings.userId, user.id), eq(ratings.gameId, gameId)))
        .limit(1);
      if (prev.length) {
        const delta = value - prev[0].value;
        await db.update(ratings).set({ value, comment }).where(eq(ratings.id, prev[0].id));
        await db
          .update(games)
          .set({ ratingSum: Math.max(0, game.ratingSum + delta) })
          .where(eq(games.id, gameId));
      } else {
        await db.insert(ratings).values({ userId: user.id, gameId, value, comment });
        await db
          .update(games)
          .set({ ratingSum: game.ratingSum + value, ratingCount: game.ratingCount + 1 })
          .where(eq(games.id, gameId));
      }
      const fresh = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
      const g = fresh[0];
      return Response.json({
        ok: true,
        rating: g.ratingCount ? Math.round((g.ratingSum / g.ratingCount) * 10) / 10 : 0,
        ratingCount: g.ratingCount,
        userRating: value,
      });
    }

    if (action === "favorite") {
      const me = await requireUser();
      const existing = await db
        .select()
        .from(favorites)
        .where(and(eq(favorites.userId, me.id), eq(favorites.gameId, gameId)))
        .limit(1);
      if (existing.length) {
        await db.delete(favorites).where(eq(favorites.id, existing[0].id));
        return Response.json({ ok: true, favorite: false });
      }
      await db.insert(favorites).values({ userId: me.id, gameId });
      return Response.json({ ok: true, favorite: true });
    }

    throw Object.assign(new Error("إجراء غير معروف"), { status: 400 });
  } catch (err) {
    return handleApiError(err);
  }
}
