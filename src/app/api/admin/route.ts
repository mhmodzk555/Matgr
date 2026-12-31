import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { announcements, creditLogs, downloads, games, orders, projects, users } from "@/db/schema";
import { handleApiError, requireAdmin } from "@/lib/auth";
import { providers } from "@/lib/ai";
import { ensureSeeded } from "@/lib/seed";
import { getSettings, updateSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSeeded();
    await requireAdmin();
    const [g, u, p, o, d] = await Promise.all([
      db.select().from(games).orderBy(desc(games.createdAt)),
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(projects).orderBy(desc(projects.createdAt)).limit(50),
      db.select().from(orders).orderBy(desc(orders.createdAt)).limit(50),
      db.select().from(downloads).orderBy(desc(downloads.createdAt)).limit(50),
    ]);
    const ann = await db.select().from(announcements).orderBy(desc(announcements.createdAt));

    const totals = await db.execute(sql`select
      coalesce(sum(downloads),0)::int as dl,
      coalesce(sum(rating_count),0)::int as votes,
      coalesce(sum(size_mb),0)::bigint as bytes
      from games`);
    const t = (totals as unknown as { rows: Record<string, number>[] }).rows?.[0] ?? {};

    return Response.json({
      ok: true,
      stats: {
        games: g.length,
        users: u.length,
        projects: p.length,
        orders: o.length,
        downloads: Number(t.dl ?? 0),
        votes: Number(t.votes ?? 0),
        revenue: o.reduce((s, x) => s + x.amount, 0),
        premiumUsers: u.filter((x) => x.plan === "premium").length,
        pc: g.filter((x) => x.platform === "pc").length,
        mobile: g.filter((x) => x.platform === "mobile").length,
        mix: g.filter((x) => x.platform === "mix").length,
        ai: g.filter((x) => x.platform === "ai").length,
      },
      games: g.map((x) => ({
        id: x.id,
        slug: x.slug,
        title: x.title,
        titleEn: x.titleEn,
        platform: x.platform,
        category: x.category,
        developer: x.developer,
        coverUrl: x.coverUrl,
        videoUrl: x.videoUrl,
        sizeMb: x.sizeMb,
        version: x.version,
        downloads: x.downloads,
        ratingCount: x.ratingCount,
        ratingSum: x.ratingSum,
        downloadUrl: x.downloadUrl,
        apkUrl: x.apkUrl,
        featured: x.featured,
        isNew: x.isNew,
        offer: x.offer,
        description: x.description,
        requirements: x.requirements,
        tags: x.tags,
        gallery: x.gallery,
        androidVersion: x.androidVersion,
        releaseYear: x.releaseYear,
        onlineMode: x.onlineMode,
        graphics: x.graphics,
      })),
      users: u.map((x) => ({
        id: x.id,
        email: x.email,
        username: x.username,
        role: x.role,
        plan: x.plan,
        credits: x.credits,
        banned: x.banned,
        createdAt: x.createdAt.toISOString(),
      })),
      projects: p.map((x) => ({
        id: x.id,
        userId: x.userId,
        kind: x.kind,
        title: x.title,
        prompt: x.prompt,
        engine: x.engine,
        createdAt: x.createdAt.toISOString(),
      })),
      orders: o.map((x) => ({ ...x, createdAt: x.createdAt.toISOString() })),
      downloads: d.map((x) => ({ ...x, createdAt: x.createdAt.toISOString() })),
      announcements: ann.map((x) => ({ ...x, createdAt: x.createdAt.toISOString() })),
      providers: providers(),
      settings: await getSettings(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    await requireAdmin();
    const body = await req.json();
    const action = String(body.action ?? "");
    const data = (body.data ?? {}) as Record<string, unknown>;

    if (action === "game.save") {
      const slug =
        String(data.slug ?? "")
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9\-]+/g, "-")
          .replace(/^-|-$/g, "") || `item-${Date.now()}`;
      const payload = {
        slug,
        title: String(data.title ?? "بدون عنوان"),
        titleEn: String(data.titleEn ?? ""),
        platform: String(data.platform ?? "mobile"),
        category: String(data.category ?? "عام"),
        developer: String(data.developer ?? "GameVerse Studios"),
        description: String(data.description ?? ""),
        coverUrl: String(data.coverUrl ?? ""),
        gallery: Array.isArray(data.gallery) ? (data.gallery as string[]) : [],
        sizeMb: Number(data.sizeMb ?? 0),
        version: String(data.version ?? "1.0.0"),
        androidVersion: String(data.androidVersion ?? ""),
        releaseYear: Number(data.releaseYear ?? new Date().getFullYear()),
        requirements: (data.requirements ?? {}) as Record<string, string>,
        downloadUrl: String(data.downloadUrl ?? ""),
        apkUrl: String(data.apkUrl ?? ""),
        tags: Array.isArray(data.tags) ? (data.tags as string[]) : String(data.tags ?? "").split(",").map((s) => s.trim()).filter(Boolean),
        featured: Boolean(data.featured),
        isNew: Boolean(data.isNew),
        offer: Number(data.offer ?? 0),
        onlineMode: String(data.onlineMode ?? ""),
        graphics: String(data.graphics ?? ""),
      };
      if (data.id) {
        await db.update(games).set(payload).where(eq(games.id, Number(data.id)));
        return Response.json({ ok: true, id: Number(data.id) });
      }
      const [row] = await db.insert(games).values(payload).returning();
      return Response.json({ ok: true, id: row.id });
    }

    if (action === "game.delete") {
      await db.delete(games).where(eq(games.id, Number(data.id)));
      return Response.json({ ok: true });
    }

    if (action === "announcement.save") {
      if (data.id) {
        await db
          .update(announcements)
          .set({ title: String(data.title ?? ""), body: String(data.body ?? ""), type: String(data.type ?? "news"), active: Boolean(data.active ?? true) })
          .where(eq(announcements.id, Number(data.id)));
        return Response.json({ ok: true });
      }
      await db.insert(announcements).values({
        title: String(data.title ?? ""),
        body: String(data.body ?? ""),
        type: String(data.type ?? "news"),
      });
      return Response.json({ ok: true });
    }

    if (action === "announcement.delete") {
      await db.delete(announcements).where(eq(announcements.id, Number(data.id)));
      return Response.json({ ok: true });
    }

    if (action === "user.update") {
      const id = Number(data.id);
      const patch: Record<string, unknown> = {};
      if (data.role !== undefined) patch.role = String(data.role);
      if (data.plan !== undefined) patch.plan = String(data.plan);
      if (data.credits !== undefined) patch.credits = Number(data.credits);
      if (data.banned !== undefined) patch.banned = Boolean(data.banned);
      await db.update(users).set(patch).where(eq(users.id, id));
      if (patch.credits !== undefined)
        await db.insert(creditLogs).values({ userId: id, delta: Number(patch.credits), reason: "تعديل المدير للرصيد" });
      return Response.json({ ok: true });
    }

    if (action === "user.delete") {
      await db.delete(users).where(eq(users.id, Number(data.id)));
      return Response.json({ ok: true });
    }

    if (action === "settings.save") {
      const patch: Record<string, unknown> = {};
      if (data.aiCosts) patch.aiCosts = data.aiCosts as Record<string, number>;
      if (data.toolsEnabled) patch.toolsEnabled = data.toolsEnabled as Record<string, boolean>;
      if (data.signupCredits !== undefined) patch.signupCredits = Number(data.signupCredits);
      if (data.premiumCredits !== undefined) patch.premiumCredits = Number(data.premiumCredits);
      if (data.maintenance !== undefined) patch.maintenance = Boolean(data.maintenance);
      const next = await updateSettings(patch as never);
      return Response.json({ ok: true, settings: next });
    }

    if (action === "order.status") {
      await db.update(orders).set({ status: String(data.status ?? "paid") }).where(eq(orders.id, Number(data.id)));
      return Response.json({ ok: true });
    }

    throw Object.assign(new Error("إجراء غير معروف"), { status: 400 });
  } catch (err) {
    return handleApiError(err);
  }
}
