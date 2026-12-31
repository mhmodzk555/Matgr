import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { projects } from "@/db/schema";
import { getCurrentUser, handleApiError, requireUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await ensureSeeded();
    const user = await getCurrentUser();
    if (!user) return Response.json({ ok: true, items: [] });
    const url = new URL(req.url);
    const kind = url.searchParams.get("kind");
    const rows = await db
      .select()
      .from(projects)
      .where(kind ? and(eq(projects.userId, user.id), eq(projects.kind, kind)) : eq(projects.userId, user.id))
      .orderBy(desc(projects.createdAt))
      .limit(60);
    return Response.json({
      ok: true,
      items: rows.map((p) => ({
        id: p.id,
        kind: p.kind,
        title: p.title,
        prompt: p.prompt,
        engine: p.engine,
        config: p.config,
        code: p.code,
        createdAt: p.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const me = await requireUser();
    const body = await req.json();
    const [row] = await db
      .insert(projects)
      .values({
        userId: me.id,
        kind: String(body.kind ?? "image"),
        title: String(body.title ?? "مشروع بدون اسم").slice(0, 120),
        prompt: String(body.prompt ?? "").slice(0, 1200),
        engine: String(body.engine ?? "gameverse-local"),
        config: (body.config ?? {}) as Record<string, unknown>,
        code: String(body.code ?? ""),
      })
      .returning();
    return Response.json({ ok: true, id: row.id });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const me = await requireUser();
    const url = new URL(req.url);
    const id = Number(url.searchParams.get("id") ?? 0);
    if (!id) throw Object.assign(new Error("معرّف المشروع مطلوب"), { status: 400 });
    await db.delete(projects).where(and(eq(projects.id, id), eq(projects.userId, me.id)));
    return Response.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
