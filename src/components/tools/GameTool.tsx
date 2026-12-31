"use client";

import { useState } from "react";
import { useApp } from "@/lib/appctx";
import type { GameDesign } from "@/lib/ai";
import { downloadText } from "@/lib/render";
import { Badge, Icon, Spinner } from "@/components/ui";
import { Field, GenButton, GenLog, ProjectList, PromptBox, Segmented, ToolShell, runGenerate, useProjects } from "@/components/tools/shared";

const ACCENT = "#22d3ee";
const EXAMPLES = [
  "لعبة فضائية: أدافع عن محطتي ضد موجات سفن معادية",
  "لعبة سباق سيارات نيون في شوارع مدينة مستقبلية",
  "لعبة منصات: بطل يقفز بين الجبال ويجمع البلورات",
  "لعبة عالم مفتوح في الصحراء أجمع الكنوز وأتجنّب الأعداء",
];

type Cfg = {
  genre: string;
  difficulty: string;
  levels: number;
  palette: { name: string; bg: [string, string]; accent: string; accent2: string; glow: string };
  seed: number;
  playerColor: string;
  enemyColor: string;
  speed: number;
  gravity: number;
  fireRate: number;
  enemyRate: number;
  title: string;
};

type Res = { design: GameDesign; config: Cfg; code: string; engine: string; cost: number; user?: { credits: number } };

export default function GameTool({ onClose }: { onClose: () => void }) {
  const { toast, user, setUser, refreshUser, ai } = useApp();
  const cost = user?.plan === "premium" ? Math.ceil((ai.costs.game ?? 0) / 2) : (ai.costs.game ?? 0);
  const [prompt, setPrompt] = useState("");
  const [genre, setGenre] = useState<"auto" | "shooter" | "racer" | "platformer" | "explorer">("auto");
  const [difficulty, setDifficulty] = useState("auto");
  const [levels, setLevels] = useState(6);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [design, setDesign] = useState<GameDesign | null>(null);
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [code, setCode] = useState("");
  const [engine, setEngine] = useState("gameverse-local");
  const [full, setFull] = useState(false);
  const [tab, setTab] = useState<"play" | "doc" | "code">("play");
  const { projects, reload, remove } = useProjects("game");

  const generate = async () => {
    if (prompt.trim().length < 6) {
      toast("صف لعبتك بتفصيل أكثر (6 أحرف على الأقل)", "err");
      return;
    }
    setBusy(true);
    try {
      const r = await runGenerate<Res>(
        "game",
        prompt,
        { genre, difficulty, levels },
        setLog,
        [
          "analyze prompt → genre, world, mood",
          "design world, characters and abilities",
          "generate level objectives + difficulty curve",
          "compile Canvas runtime code",
          "bundle single-file HTML5 project",
        ],
      );
      setDesign(r.design);
      setCfg(r.config);
      setCode(r.code);
      setEngine(r.engine);
      setTab("play");
      if (r.user?.credits !== undefined && user) setUser({ ...user, credits: r.user.credits });
      else refreshUser();
      toast(`تم إنشاء اللعبة · ${r.code.length.toLocaleString("ar-EG")} سطر من الكود · خصم ${r.cost} نقطة`, "ok");
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "فشل التوليد", "err");
    } finally {
      setBusy(false);
    }
  };

  const apply = (d: GameDesign, c: Cfg, src: string) => {
    setDesign(d);
    setCfg(c);
    setCode(src);
    setTab("play");
  };

  return (
    <ToolShell title="صانع الألعاب" en="AI GAME CREATOR" icon="gamepad" accent={ACCENT} onClose={onClose}>
      <PromptBox
        value={prompt}
        onChange={setPrompt}
        accent={ACCENT}
        placeholder="صف لعبتك: الفكرة، العالم، البطل، طريقة اللعب، الهدف… مثال: لعبة سباق سيارات نيون في طوكيو بمراحل متصاعدة"
        examples={EXAMPLES}
      />

      <div className="mt-4 space-y-3">
        <Field label="نمط اللعب">
          <Segmented
            accent={ACCENT}
            value={genre}
            onChange={setGenre}
            options={[
              { id: "auto", label: "تلقائي" },
              { id: "shooter", label: "تصويب" },
              { id: "racer", label: "سباق" },
              { id: "platformer", label: "منصات" },
              { id: "explorer", label: "استكشاف" },
            ]}
          />
        </Field>
        <Field label="الصعوبة">
          <Segmented
            accent={ACCENT}
            value={difficulty}
            onChange={setDifficulty}
            options={[
              { id: "auto", label: "تلقائي" },
              { id: "سهل", label: "سهل" },
              { id: "متوسط", label: "متوسط" },
              { id: "صعب", label: "صعب" },
              { id: "خبير", label: "خبير" },
            ]}
          />
        </Field>
        <Field label="عدد المراحل" hint={`${levels} مرحلة`}>
          <input type="range" min={3} max={12} step={1} value={levels} onChange={(e) => setLevels(Number(e.target.value))} className="w-full" />
        </Field>
      </div>

      <div className="mt-4">
        <GenButton busy={busy} onClick={generate} cost={cost} label="إنشاء اللعبة" accent={ACCENT} />
      </div>

      <div className="mt-4">
        <GenLog lines={log} active={busy} />
      </div>

      {design && cfg && (
        <div className="mt-4 space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#0b0916] p-4">
            <span className="absolute -left-10 -top-14 h-36 w-36 rounded-full opacity-25 blur-2xl" style={{ background: cfg.palette.accent }} />
            <div className="relative flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-[19px] font-black leading-tight">{design.title}</h3>
                <p className="font-mono text-[9.5px] tracking-[0.16em] text-muted">{design.engine}</p>
              </div>
              <Badge tone="neon">{design.genre}</Badge>
            </div>
            <div className="relative mt-2.5 flex flex-wrap gap-1.5">
              <Badge tone="violet">{design.difficulty}</Badge>
              <Badge tone="lime">{design.levels.length} مراحل</Badge>
              <Badge tone="gold">عالم {design.world.name}</Badge>
              <Badge tone="dark">بذرة #{cfg.seed.toString(16)}</Badge>
              <Badge tone="magenta">{engine}</Badge>
            </div>
          </div>

          <div className="flex gap-1 rounded-xl border border-white/10 bg-black/40 p-1">
            {[
              { id: "play", label: "تشغيل", icon: "play" },
              { id: "doc", label: "وثيقة التصميم", icon: "layers" },
              { id: "code", label: "الكود", icon: "code" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-[11.5px] font-bold transition ${tab === t.id ? "text-black" : "text-muted"}`}
                style={tab === t.id ? { background: `linear-gradient(120deg, ${ACCENT}, #a855f7)` } : undefined}
              >
                <Icon name={t.icon} className="h-3.5 w-3.5" />
                {t.label}
              </button>
            ))}
          </div>

          {tab === "play" && (
            <div className="space-y-2">
              <div className={`relative overflow-hidden rounded-2xl border border-neon/25 bg-black ${full ? "h-[640px]" : "h-[420px]"}`}>
                <iframe
                  title={`معاينة ${design.title}`}
                  srcDoc={code}
                  sandbox="allow-scripts"
                  className="h-full w-full border-0"
                />
                {busy && (
                  <div className="absolute inset-0 grid place-items-center bg-black/70">
                    <Spinner className="h-6 w-6 text-neon" />
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setFull((f) => !f)} className="btn-ghost flex-1 rounded-xl py-2.5 text-[12px] font-bold">
                  <Icon name={full ? "x" : "expand"} className="mr-1 inline h-4 w-4" />
                  {full ? "تصغير المعاينة" : "ملء الشاشة"}
                </button>
                <button onClick={() => downloadText(code, `${cfg.title || "gameverse-game"}.html`, "text/html;charset=utf-8")} className="btn-neon flex-1 rounded-xl py-2.5 text-[12px]">
                  تنزيل اللعبة HTML
                </button>
              </div>
              <p className="text-[10.5px] leading-relaxed text-muted">
                اللعبة تعمل داخل إطار معزول (sandbox) باللمس أو بالأسهم والمسطرة. الملف الناتج مستقل بالكامل ويمكن رفعه على أي
                استضافة أو تضمينه في تطبيق أندرويد عبر WebView.
              </p>
            </div>
          )}

          {tab === "doc" && (
            <div className="space-y-3">
              <div className="panel rounded-2xl p-3.5">
                <p className="flex items-center gap-2 font-display text-[13.5px] font-bold">
                  <Icon name="globe" className="h-4 w-4 text-neon" /> العالم
                </p>
                <p className="mt-1.5 text-[12.5px] font-bold" style={{ color: cfg.palette.accent }}>
                  {design.world.name} — {design.world.biome}
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-cream/70">{design.world.description}</p>
              </div>

              <div className="panel rounded-2xl p-3.5">
                <p className="mb-2 flex items-center gap-2 font-display text-[13.5px] font-bold">
                  <Icon name="users" className="h-4 w-4 text-magenta" /> الشخصيات
                </p>
                <div className="space-y-2">
                  {design.characters.map((c) => (
                    <div key={c.name} className="flex items-start gap-2.5 rounded-xl bg-black/35 p-2.5">
                      <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: c.color, boxShadow: `0 0 12px ${c.color}` }} />
                      <div>
                        <p className="text-[12.5px] font-bold">{c.name}</p>
                        <p className="text-[11px] text-muted">{c.role}</p>
                        <p className="text-[11px]" style={{ color: c.color }}>
                          القدرة: {c.ability}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="panel rounded-2xl p-3.5">
                <p className="mb-2 flex items-center gap-2 font-display text-[13.5px] font-bold">
                  <Icon name="layers" className="h-4 w-4 text-lime" /> المراحل
                </p>
                <div className="space-y-1.5">
                  {design.levels.map((l) => (
                    <div key={l.id} className="flex items-center gap-2.5 rounded-xl bg-black/35 px-3 py-2">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-gradient-to-br from-neon to-violet font-mono text-[11px] font-black text-black">{l.id}</span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-[12px] font-bold">{l.name}</p>
                        <p className="line-clamp-1 text-[10.5px] text-muted">الهدف: {l.objective}</p>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] text-gold">×{l.difficulty}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="panel rounded-2xl p-3.5">
                <p className="mb-2 flex items-center gap-2 font-display text-[13.5px] font-bold">
                  <Icon name="bolt" className="h-4 w-4 text-gold" /> الميكانيكا والإعدادات
                </p>
                <ul className="space-y-1">
                  {design.mechanics.map((m) => (
                    <li key={m} className="flex items-start gap-1.5 text-[11.5px] text-cream/75">
                      <Icon name="check" className="mt-[3px] h-3 w-3 shrink-0 text-lime" strokeWidth={3} />
                      {m}
                    </li>
                  ))}
                </ul>
                <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[10.5px]">
                  {[
                    ["speed", cfg.speed],
                    ["gravity", cfg.gravity],
                    ["fireRate", cfg.fireRate],
                    ["enemyRate", cfg.enemyRate],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="rounded-lg bg-black/40 px-2.5 py-1.5">
                      <span className="text-muted">{k}: </span>
                      <span className="text-neon">{String(v)}</span>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => downloadText(JSON.stringify({ design, config: cfg }, null, 2), `project-${design.title}.json`, "application/json")}
                  className="btn-ghost mt-2.5 w-full rounded-xl py-2 text-[11.5px] font-bold"
                >
                  تصدير المشروع JSON
                </button>
              </div>
            </div>
          )}

          {tab === "code" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2">
                <span className="font-mono text-[10.5px] text-muted">
                  {code.split("\n").length} سطر · {(code.length / 1024).toFixed(1)}KB · HTML5 Canvas
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(code).catch(() => {});
                      toast("تم نسخ الكود", "ok");
                    }}
                    className="rounded-lg border border-white/12 px-2 py-1 text-[10.5px] font-bold text-muted hover:text-neon"
                  >
                    نسخ
                  </button>
                  <button onClick={() => downloadText(code, `${design.title}.html`, "text/html;charset=utf-8")} className="rounded-lg border border-neon/40 bg-neon/10 px-2 py-1 text-[10.5px] font-bold text-neon">
                    تنزيل
                  </button>
                </div>
              </div>
              <pre className="max-h-[420px] overflow-auto rounded-2xl border border-white/10 bg-black/75 p-3 font-mono text-[10px] leading-relaxed text-lime/85" dir="ltr">
                {code}
              </pre>
            </div>
          )}
        </div>
      )}

      <div className="mt-6">
        <p className="mb-2 flex items-center gap-2 font-display text-[14px] font-bold">
          <Icon name="folder" className="h-4 w-4 text-violet2" /> ألعاب محفوظة
        </p>
        <ProjectList
          projects={projects}
          icon="gamepad"
          accent={ACCENT}
          emptyHint="لا ألعاب محفوظة بعد — صِف لعبتك الأولى."
          onOpen={(p) => {
            const d = p.config?.design as GameDesign | undefined;
            const c = p.config?.config as Cfg | undefined;
            if (!d || !c || !p.code) return toast("المشروع لا يحتوي كودًا", "err");
            apply(d, c, p.code);
            setPrompt(p.prompt);
            toast("تمت استعادة اللعبة", "ok");
          }}
          onDelete={async (id) => {
            await remove(id);
            toast("تم حذف المشروع", "info");
          }}
        />
      </div>
    </ToolShell>
  );
}
