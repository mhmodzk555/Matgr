import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { creditLogs, projects, users } from "@/db/schema";
import { CREDIT_COST, generateGame, generateImage, generateMusic, generateVideo, providers } from "@/lib/ai";
import { getCurrentUserRow, handleApiError, toPublicUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const OPENAI_KEY = process.env.OPENAI_API_KEY;
const STABILITY_KEY = process.env.STABILITY_API_KEY;

/** إثراء النص عبر OpenAI إن كان المفتاح مُهيّأً — وإلا يعود المحرك المحلي. */
async function openAiText(system: string, prompt: string): Promise<string | null> {
  if (!OPENAI_KEY) return null;
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${OPENAI_KEY}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
        temperature: 0.9,
        max_tokens: 600,
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? null;
  } catch {
    return null;
  }
}

async function stabilityImage(prompt: string): Promise<string | null> {
  if (!STABILITY_KEY) return null;
  try {
    const res = await fetch("https://api.stability.ai/v2beta/stable-image/generate/core", {
      method: "POST",
      headers: { Authorization: `Bearer ${STABILITY_KEY}`, Accept: "image/*" },
      body: (() => {
        const f = new FormData();
        f.append("prompt", prompt);
        f.append("output_format", "png");
        return f;
      })(),
      signal: AbortSignal.timeout(45000),
    });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET() {
  await ensureSeeded();
  const cfg = await getSettings();
  return Response.json({ ok: true, costs: cfg.aiCosts, tools: cfg.toolsEnabled, maintenance: cfg.maintenance, providers: providers() });
}

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const body = await req.json();
    const kind = String(body.kind ?? "");
    const prompt = String(body.prompt ?? "").trim();
    const options = (body.options ?? {}) as Record<string, unknown>;

    if (!["game", "video", "music", "image"].includes(kind))
      throw Object.assign(new Error("نوع الأداة غير معروف"), { status: 400 });
    if (prompt.length < 4)
      throw Object.assign(new Error("اكتب وصفًا لا يقل عن 4 أحرف حتى يفهمك المحرك"), { status: 400 });

    const cfgSettings = await getSettings();
    if (cfgSettings.maintenance)
      throw Object.assign(new Error("الاستوديو في وضع الصيانة مؤقتًا — حاول بعد قليل"), { status: 503 });
    if (cfgSettings.toolsEnabled[kind] === false)
      throw Object.assign(new Error("هذه الأداة موقوفة حاليًا بقرار الإدارة"), { status: 403 });

    const userRow = await getCurrentUserRow();
    const anonymous = !userRow;
    const base = cfgSettings.aiCosts[kind] ?? CREDIT_COST[kind];
    const cost = anonymous ? 0 : userRow!.plan === "premium" ? Math.ceil(base / 2) : base;

    if (userRow && userRow.credits < cost)
      throw Object.assign(
        new Error(`رصيدك غير كافٍ — تحتاج ${cost} نقطة ولديك ${userRow.credits}. يمكنك الترقية أو شراء رصيد من تبويب حسابي.`),
        { status: 402 },
      );

    let payload: Record<string, unknown> = {};
    let code = "";
    let title = prompt.slice(0, 60);
    let engine = "gameverse-local";

    if (kind === "game") {
      const g = generateGame(prompt, options as never);
      payload = { design: g.design, config: g.config, code: g.code };
      code = g.code;
      title = g.design.title;
    } else if (kind === "image") {
      const cfg = generateImage(prompt, options as never);
      payload = { config: cfg };
      const remote = await stabilityImage(prompt);
      if (remote) {
        payload.remoteImage = remote;
        engine = "stability-ai";
      }
      title = cfg.title;
    } else if (kind === "music") {
      const cfg = generateMusic(prompt, options as never);
      payload = { config: cfg };
      const enriched = await openAiText(
        "أنت شاعر غنائي محترف. اكتب كلمات أغنية أصلية من 4 مقاطع، كل مقطع 4 أسطر، بلهجة المطلوب، بدون شرح.",
        `الموضوع: ${prompt}\nاللهجة: ${cfg.dialect}\nالنمط: ${cfg.style}`,
      );
      if (enriched) {
        payload.remoteLyrics = enriched;
        engine = "openai+gameverse-local";
      }
      title = cfg.title;
    } else if (kind === "video") {
      const cfg = generateVideo(prompt, options as never);
      const story = await openAiText(
        "أنت مخرج إعلانات. اكتب 6 مشاهد قصيرة لفيديو: لكل مشهد عنوان وجملة تعليق صوتي بالعربية، بصيغة JSON.",
        prompt,
      );
      payload = { config: cfg };
      if (story) {
        payload.remoteStoryboard = story;
        engine = "openai+gameverse-local";
      }
      title = cfg.title;
    }

    let projectId: number | null = null;
    if (userRow) {
      await db.update(users).set({ credits: userRow.credits - cost }).where(eq(users.id, userRow.id));
      await db.insert(creditLogs).values({ userId: userRow.id, delta: -cost, reason: `توليد ${kind}` });
      const [row] = await db
        .insert(projects)
        .values({
          userId: userRow.id,
          kind,
          title,
          prompt,
          engine,
          config: payload as Record<string, unknown>,
          code,
        })
        .returning();
      projectId = row.id;
      const [fresh] = await db.select().from(users).where(eq(users.id, userRow.id)).limit(1);
      payload.user = toPublicUser(fresh);
    } else {
      payload.guest = true;
    }

    const stats = await db.execute(sql`select count(*)::int as c from projects`);
    payload.projectId = projectId;
    payload.engine = engine;
    payload.cost = cost;
    payload.totalProjects = Number((stats as unknown as { rows: { c: number }[] }).rows?.[0]?.c ?? 0);
    return Response.json({ ok: true, ...payload });
  } catch (err) {
    return handleApiError(err);
  }
}
