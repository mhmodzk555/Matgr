import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  announcements,
  downloads,
  favorites,
  games,
  ratings,
  type GameRow,
} from "@/db/schema";
import type { Bootstrap, Game } from "@/lib/types";

export function mapGame(
  row: GameRow,
  userRating: number | null = null,
  isFavorite = false,
): Game {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    titleEn: row.titleEn,
    platform: row.platform as Game["platform"],
    category: row.category,
    developer: row.developer,
    description: row.description,
    coverUrl: row.coverUrl,
    gallery: (row.gallery ?? []) as string[],
    videoUrl: row.videoUrl,
    sizeMb: row.sizeMb,
    version: row.version,
    androidVersion: row.androidVersion,
    releaseYear: row.releaseYear,
    requirements: (row.requirements ?? {}) as Record<string, string>,
    rating: row.ratingCount > 0 ? Math.round((row.ratingSum / row.ratingCount) * 10) / 10 : 0,
    ratingCount: row.ratingCount,
    downloads: row.downloads,
    downloadUrl: row.downloadUrl,
    apkUrl: row.apkUrl,
    tags: (row.tags ?? []) as string[],
    featured: row.featured,
    isNew: row.isNew,
    offer: row.offer,
    onlineMode: row.onlineMode,
    graphics: row.graphics,
    createdAt: row.createdAt.toISOString(),
    userRating,
    isFavorite,
  };
}

export async function userGameMeta(userId: number | null, gameIds: number[]) {
  if (!userId || gameIds.length === 0) return { ratings: new Map<number, number>(), favs: new Set<number>() };
  const [r, f] = await Promise.all([
    db.select().from(ratings).where(and(eq(ratings.userId, userId), inArray(ratings.gameId, gameIds))),
    db.select().from(favorites).where(and(eq(favorites.userId, userId), inArray(favorites.gameId, gameIds))),
  ]);
  return {
    ratings: new Map(r.map((x) => [x.gameId, x.value])),
    favs: new Set(f.map((x) => x.gameId)),
  };
}

export type ListOptions = {
  platform?: string[];
  category?: string;
  q?: string;
  sort?: "new" | "top" | "rating" | "size";
  limit?: number;
  featuredOnly?: boolean;
  offersOnly?: boolean;
};

export async function listGames(opts: ListOptions = {}) {
  const where: ReturnType<typeof eq>[] = [];
  if (opts.platform?.length) where.push(inArray(games.platform, opts.platform));
  if (opts.category && opts.category !== "الكل") where.push(eq(games.category, opts.category));
  if (opts.featuredOnly) where.push(eq(games.featured, true));
  if (opts.offersOnly) where.push(sql`${games.offer} > 0`);
  if (opts.q?.trim()) {
    const term = `%${opts.q.trim()}%`;
    where.push(
      or(ilike(games.title, term), ilike(games.titleEn, term), ilike(games.category, term), ilike(games.developer, term))!,
    );
  }
  const order =
    opts.sort === "top"
      ? desc(games.downloads)
      : opts.sort === "rating"
        ? sql`(${games.ratingSum}::float / greatest(${games.ratingCount},1)) desc`
        : opts.sort === "size"
          ? desc(games.sizeMb)
          : desc(games.createdAt);
  const rows = await db
    .select()
    .from(games)
    .where(where.length ? and(...where) : undefined)
    .orderBy(order)
    .limit(opts.limit ?? 100);
  return rows;
}

/** اقتراحات مبنية على سلوك المستخدم الفعلي: مفضلة + تقييمات + سجل تحميلات */
export async function getSuggested(userId: number | null, all: GameRow[]): Promise<GameRow[]> {
  if (!userId) return [];
  const [favs, rats, dls] = await Promise.all([
    db.select().from(favorites).where(eq(favorites.userId, userId)),
    db.select().from(ratings).where(eq(ratings.userId, userId)),
    db.select().from(downloads).where(eq(downloads.userId, userId)),
  ]);
  const seen = new Set<number>();
  const affinity = new Map<string, number>();
  const catOf = new Map(all.map((g) => [g.id, g.category]));
  const add = (id: number, weight: number) => {
    seen.add(id);
    const c = catOf.get(id);
    if (c) affinity.set(c, (affinity.get(c) ?? 0) + weight);
  };
  favs.forEach((f) => add(f.gameId, 4));
  rats.forEach((r) => add(r.gameId, r.value));
  dls.forEach((d) => add(d.gameId, 2));
  if (affinity.size === 0) return [];
  const top = [...affinity.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([c]) => c);
  const byDownloads = (a: GameRow, b: GameRow) => b.downloads - a.downloads;
  const matched = all.filter((g) => !seen.has(g.id) && top.includes(g.category)).sort(byDownloads);
  if (matched.length >= 6) return matched.slice(0, 10);
  const rest = all.filter((g) => !seen.has(g.id)).sort(byDownloads);
  return [...matched, ...rest.filter((g) => !matched.includes(g))].slice(0, 10);
}

export async function getBootstrap(userId: number | null): Promise<Bootstrap> {
  const all = await db.select().from(games).orderBy(desc(games.downloads));
  const meta = await userGameMeta(userId, all.map((g) => g.id));
  const ann = await db.select().from(announcements).orderBy(desc(announcements.createdAt)).limit(8);

  const suggestedRows = await getSuggested(userId, all);
  const newest = [...all].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const featured = all.filter((g) => g.featured);
  const offers = all.filter((g) => g.offer > 0);

  return {
    suggested: suggestedRows.map((g) => mapGame(g, meta.ratings.get(g.id) ?? null, meta.favs.has(g.id))),
    featured: featured.slice(0, 8).map((g) => mapGame(g, meta.ratings.get(g.id) ?? null, meta.favs.has(g.id))),
    latest: newest.slice(0, 12).map((g) => mapGame(g, meta.ratings.get(g.id) ?? null, meta.favs.has(g.id))),
    top: all.slice(0, 12).map((g) => mapGame(g, meta.ratings.get(g.id) ?? null, meta.favs.has(g.id))),
    offers: offers.slice(0, 10).map((g) => mapGame(g, meta.ratings.get(g.id) ?? null, meta.favs.has(g.id))),
    aiApps: all
      .filter((g) => g.platform === "ai")
      .map((g) => mapGame(g, meta.ratings.get(g.id) ?? null, meta.favs.has(g.id))),
    announcements: ann.map((a) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      type: a.type,
      createdAt: a.createdAt.toISOString(),
    })),
    counts: {
      pc: all.filter((g) => g.platform === "pc").length,
      mobile: all.filter((g) => g.platform === "mobile").length,
      mix: all.filter((g) => g.platform === "mix").length,
      ai: all.filter((g) => g.platform === "ai").length,
      all: all.length,
    },
  };
}

export { formatCount, formatSize } from "@/lib/format";
