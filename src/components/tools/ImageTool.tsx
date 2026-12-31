"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/appctx";
import type { ImageConfig } from "@/lib/ai";
import {
  applyEdit,
  canvasToBlob,
  DEFAULT_EDIT,
  downloadBlob,
  downloadText,
  EDIT_PRESETS,
  loadImage,
  renderImage,
  RATIO_SIZE,
  type EditOptions,
} from "@/lib/render";
import { Badge, Chip, Icon, Spinner } from "@/components/ui";
import { Field, GenButton, GenLog, ProjectList, PromptBox, Segmented, ToolShell, runGenerate, useProjects } from "@/components/tools/shared";

const ACCENT = "#b6ff3d";
const EXAMPLES = [
  "غلاف ألبوم لأغنية عن الليل والمدينة بأسلوب نيون",
  "شعار لفريق ألعاب إلكتروني اسمه الصقور",
  "صورة مصغرة ليوتيوب عن لعبة سيارات في طوكيو",
  "خلفية هاتف بنفسجية بمجرات ونجوم",
  "شخصية محاربة في عالم خيالي مظلم",
];

type Res = { config: ImageConfig; remoteImage?: string; engine: string; cost: number; projectId: number | null; guest?: boolean; user?: { credits: number } };

export default function ImageTool({ onClose }: { onClose: () => void }) {
  const { toast, user, setUser, refreshUser, ai } = useApp();
  const cost = user?.plan === "premium" ? Math.ceil((ai.costs.image ?? 0) / 2) : (ai.costs.image ?? 0);
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<"auto" | ImageConfig["style"]>("auto");
  const [ratio, setRatio] = useState<"1:1" | "16:9" | "9:16" | "4:5">("1:1");
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [cfg, setCfg] = useState<ImageConfig | null>(null);
  const [remote, setRemote] = useState<string | null>(null);
  const [engine, setEngine] = useState("gameverse-local");
  const [variation, setVariation] = useState(0);
  const [exporting, setExporting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bigRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"gen" | "edit">("gen");
  const [srcImg, setSrcImg] = useState<HTMLImageElement | null>(null);
  const [srcName, setSrcName] = useState("");
  const [edit, setEdit] = useState<EditOptions>(DEFAULT_EDIT);
  const [editInfo, setEditInfo] = useState("");
  const editRef = useRef<HTMLCanvasElement>(null);
  const editFileRef = useRef<HTMLInputElement>(null);
  const { projects, reload, remove } = useProjects("image");

  const draw = async (config: ImageConfig, seedOffset = 0) => {
    if (!canvasRef.current) return;
    try {
      await document.fonts?.ready;
    } catch {
      /* الخطوط غير متاحة */
    }
    renderImage(canvasRef.current, seedOffset ? { ...config, seed: config.seed + seedOffset * 7919 } : config, 0.55);
  };

  useEffect(() => {
    if (cfg) draw(cfg, variation);
  }, [cfg, variation]);

  const generate = async () => {
    if (prompt.trim().length < 4) {
      toast("اكتب وصفًا أوضح للصورة التي تريدها", "err");
      return;
    }
    setBusy(true);
    setRemote(null);
    try {
      const r = await runGenerate<Res>(
        "image",
        prompt,
        { style, ratio },
        setLog,
        [
          "analyze prompt → keywords, intent, mood",
          "select palette + composition style",
          "build layered scene graph",
          "render procedural artwork",
          "apply typography + grain + vignette",
        ],
      );
      setCfg(r.config);
      setEngine(r.engine);
      setVariation(0);
      if (r.remoteImage) setRemote(r.remoteImage);
      if (r.user?.credits !== undefined && user) setUser({ ...user, credits: r.user.credits });
      else refreshUser();
      toast(`تم توليد الصورة · خصم ${r.cost} نقطة`, "ok");
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "فشل التوليد", "err");
    } finally {
      setBusy(false);
    }
  };

  const exportPng = async (scale: number, name: string) => {
    if (!cfg || !bigRef.current) return;
    setExporting(true);
    try {
      await document.fonts?.ready;
      renderImage(bigRef.current, variation ? { ...cfg, seed: cfg.seed + variation * 7919 } : cfg, scale);
      const blob = await canvasToBlob(bigRef.current, "image/png");
      downloadBlob(blob, name);
      toast(`تم تنزيل ${name} بدقة ${RATIO_SIZE[cfg.ratio].w * scale}×${RATIO_SIZE[cfg.ratio].h * scale}`, "ok");
    } catch (e) {
      toast(e instanceof Error ? e.message : "فشل التصدير", "err");
    } finally {
      setExporting(false);
    }
  };

  const restore = (p: { config: Record<string, unknown> }) => {
    const c = p.config?.config as ImageConfig | undefined;
    if (!c) {
      toast("لا يمكن استعادة هذا المشروع", "err");
      return;
    }
    setCfg(c);
    setPrompt((c.title as string) ?? "");
    setVariation(0);
    toast("تمت استعادة المشروع", "ok");
  };

  useEffect(() => {
    if (!editRef.current || !srcImg) return;
    const info = applyEdit(editRef.current, srcImg, edit);
    setEditInfo(`${info.preset} · ${info.W}×${info.H}`);
  }, [srcImg, edit]);

  const pickSource = async (file: File | undefined) => {
    if (!file) return;
    try {
      const url = URL.createObjectURL(file);
      const img = await loadImage(url);
      setSrcImg(img);
      setSrcName(file.name);
      toast("تم تحميل الصورة — عدّلها ثم صدّرها", "ok");
    } catch {
      toast("تعذّر قراءة الصورة", "err");
    }
  };

  const exportEdit = async () => {
    if (!editRef.current || !srcImg) return;
    const blob = await canvasToBlob(editRef.current, "image/png");
    downloadBlob(blob, `gameverse-edit-${srcName.replace(/\.[^.]+$/, "") || "image"}.png`);
    toast("تم تنزيل الصورة المعدّلة", "ok");
  };

  return (
    <ToolShell title="مولّد الصور" en="AI IMAGE GENERATOR" icon="image" accent={ACCENT} onClose={onClose}>
      <Segmented
        accent={ACCENT}
        value={mode}
        onChange={(v) => setMode(v)}
        options={[
          { id: "gen", label: "توليد من النص", icon: "wand" },
          { id: "edit", label: "تعديل صورة", icon: "image" },
        ]}
      />

      {mode === "edit" ? (
        <div className="mt-4 space-y-3">
          <input ref={editFileRef} type="file" accept="image/*" hidden onChange={(e) => pickSource(e.target.files?.[0])} />
          {!srcImg ? (
            <button onClick={() => editFileRef.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-lime/35 bg-lime/[0.05] px-4 py-10 text-center">
              <Icon name="upload" className="h-6 w-6 text-lime" />
              <span className="font-display text-[14px] font-bold">اختر صورة من جهازك</span>
              <span className="max-w-[36ch] text-[11.5px] leading-relaxed text-muted">
                عدّل أغلفة الألعاب والصور والخلفيات: فلاتر نيون وبنفسجي وذهبي، توهّج، حبيبات فيلم، خطوط مسح، تظليل حواف، قص
                بالمقاسات الجاهزة، وإضافة نص عربي مضيء.
              </span>
            </button>
          ) : (
            <>
              <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-black">
                <canvas ref={editRef} className="block max-h-[420px] w-full object-contain" />
                <span className="absolute right-2 top-2 rounded-md bg-black/70 px-2 py-[3px] font-mono text-[10px] text-lime">{editInfo}</span>
              </div>

              <div>
                <p className="mb-1.5 text-[11.5px] font-bold text-cream/80">الفلتر</p>
                <div className="rail -mx-1 px-1">
                  {EDIT_PRESETS.map((pr) => (
                    <Chip key={pr.id} active={edit.preset === pr.id} onClick={() => setEdit({ ...edit, preset: pr.id })}>
                      {pr.label}
                    </Chip>
                  ))}
                </div>
              </div>

              <Field label="قوة الفلتر" hint={`${Math.round(edit.intensity * 100)}%`}>
                <input type="range" min={0} max={1} step={0.05} value={edit.intensity} onChange={(e) => setEdit({ ...edit, intensity: Number(e.target.value) })} className="w-full" />
              </Field>
              <Field label="حبيبات الفيلم" hint={`${Math.round(edit.grain * 1000) / 10}`}>
                <input type="range" min={0} max={0.12} step={0.005} value={edit.grain} onChange={(e) => setEdit({ ...edit, grain: Number(e.target.value) })} className="w-full" />
              </Field>
              <Field label="تظليل الحواف" hint={`${Math.round(edit.vignette * 100)}%`}>
                <input type="range" min={0} max={1} step={0.05} value={edit.vignette} onChange={(e) => setEdit({ ...edit, vignette: Number(e.target.value) })} className="w-full" />
              </Field>

              <div className="flex gap-2">
                <button onClick={() => setEdit({ ...edit, glow: !edit.glow })} className={`btn-ghost flex-1 rounded-xl py-2.5 text-[12px] font-bold ${edit.glow ? "text-lime" : ""}`}>
                  توهّج نيون: {edit.glow ? "مفعّل" : "مغلق"}
                </button>
                <button onClick={() => setEdit({ ...edit, scanlines: !edit.scanlines })} className={`btn-ghost flex-1 rounded-xl py-2.5 text-[12px] font-bold ${edit.scanlines ? "text-lime" : ""}`}>
                  خطوط مسح: {edit.scanlines ? "مفعّلة" : "مغلقة"}
                </button>
              </div>

              <Field label="الأبعاد (قصّ)">
                <Segmented
                  accent={ACCENT}
                  value={edit.ratio}
                  onChange={(v) => setEdit({ ...edit, ratio: v })}
                  options={[
                    { id: "original", label: "أصلي" },
                    { id: "1:1", label: "1:1" },
                    { id: "16:9", label: "16:9" },
                    { id: "9:16", label: "9:16" },
                  ]}
                />
              </Field>

              <Field label="نص على الصورة" hint="اختياري">
                <div className="flex gap-2">
                  <input
                    value={edit.text}
                    onChange={(e) => setEdit({ ...edit, text: e.target.value.slice(0, 80) })}
                    placeholder="مثال: أسطورة الظلال"
                    className="field w-full rounded-xl px-3 py-2.5 text-[12.5px] outline-none"
                  />
                  <span className="flex shrink-0 items-center gap-1">
                    {["#22d3ee", "#a855f7", "#b6ff3d", "#e0339a", "#f5b544"].map((c) => (
                      <button key={c} onClick={() => setEdit({ ...edit, textColor: c })} aria-label={`لون ${c}`} className={`h-6 w-6 rounded-full border-2 transition ${edit.textColor === c ? "border-white" : "border-white/15"}`} style={{ background: c }} />
                    ))}
                  </span>
                </div>
              </Field>

              <div className="flex gap-2">
                <button onClick={() => editFileRef.current?.click()} className="btn-ghost flex-1 rounded-xl py-2.5 text-[12px] font-bold">
                  صورة أخرى
                </button>
                <button onClick={() => setEdit(DEFAULT_EDIT)} className="btn-ghost rounded-xl px-3.5 py-2.5 text-[12px] font-bold">
                  إعادة الضبط
                </button>
                <button onClick={exportEdit} className="btn-neon flex-1 rounded-xl py-2.5 text-[12px]">
                  تنزيل PNG
                </button>
              </div>
              <p className="text-[10.5px] leading-relaxed text-muted">
                المعالجة تتم بالكامل على جهازك (Canvas) بدقة تصل إلى 1400px — لا تُرفع الصورة إلى أي خادم.
              </p>
            </>
          )}
        </div>
      ) : (
        <>
      <PromptBox
        value={prompt}
        onChange={setPrompt}
        accent={ACCENT}
        placeholder="صف الصورة: الموضوع، الأسلوب، الألوان، المزاج… مثال: غلاف لعبة خيال علمي بنيون أزرق وبنفسجي"
        examples={EXAMPLES}
      />

      <div className="mt-4 space-y-3">
        <Field label="نوع التصميم">
          <Segmented
            accent={ACCENT}
            value={style}
            onChange={setStyle}
            options={[
              { id: "auto", label: "تلقائي" },
              { id: "cover", label: "غلاف" },
              { id: "logo", label: "شعار" },
              { id: "thumbnail", label: "مصغّرة" },
              { id: "wallpaper", label: "خلفية" },
              { id: "character", label: "شخصية" },
            ]}
          />
        </Field>
        <Field label="الأبعاد" hint={ratio}>
          <Segmented
            accent={ACCENT}
            value={ratio}
            onChange={setRatio}
            options={[
              { id: "1:1", label: "1:1" },
              { id: "16:9", label: "16:9" },
              { id: "9:16", label: "9:16" },
              { id: "4:5", label: "4:5" },
            ]}
          />
        </Field>
      </div>

      <div className="mt-4">
        <GenButton busy={busy} onClick={generate} cost={cost} label="توليد الصورة" accent={ACCENT} />
      </div>

      <div className="mt-4">
        <GenLog lines={log} active={busy} />
      </div>

      {cfg && (
        <div className="mt-4 space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-black">
            {remote ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={remote} alt="نتيجة من مزوّد خارجي" className="w-full" />
            ) : (
              <canvas ref={canvasRef} className="block w-full" />
            )}
            <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
              <Badge tone="dark">{cfg.ratio}</Badge>
              <Badge tone="lime">{cfg.style}</Badge>
              {remote && <Badge tone="neon">مزوّد خارجي</Badge>}
            </div>
            {busy && (
              <div className="absolute inset-0 grid place-items-center bg-black/60">
                <Spinner className="h-6 w-6" />
              </div>
            )}
          </div>
          <canvas ref={bigRef} className="hidden" />

          <div className="panel rounded-2xl p-3.5">
            <p className="flex items-center gap-2 font-display text-[13.5px] font-bold">
              <Icon name="layers" className="h-4 w-4" style={{ color: ACCENT }} /> تحليل المحرك للوصف
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
              {[
                ["الأسلوب المكتشف", cfg.style],
                ["المشهد", cfg.scene],
                ["الطباعة", cfg.typography],
                ["عدد الأضواء", String(cfg.orbs)],
                ["البذرة", `#${(variation ? cfg.seed + variation * 7919 : cfg.seed).toString(16)}`],
                ["المحرك", engine],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-black/40 px-2.5 py-1.5">
                  <p className="text-[9.5px] text-muted">{k}</p>
                  <p className="font-mono text-[11px] font-bold text-cream/90">{v}</p>
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <span className="text-[10px] text-muted">اللوحة اللونية:</span>
              {[cfg.palette.bg[0], cfg.palette.bg[1], cfg.palette.accent, cfg.palette.accent2, cfg.palette.glow].map((c) => (
                <span key={c} className="h-5 w-5 rounded-md border border-white/20" style={{ background: c }} title={c} />
              ))}
              <span className="mr-auto text-[10px] text-muted">{cfg.palette.name}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={() => setVariation((v) => v + 1)} disabled={Boolean(remote)} className="btn-ghost flex-1 rounded-xl py-2.5 text-[12px] font-bold disabled:opacity-40">
              تنويعة مجانية ({variation})
            </button>
            <button onClick={() => exportPng(1, `gameverse-${cfg.title || "image"}.png`)} disabled={exporting} className="btn-neon flex-1 rounded-xl py-2.5 text-[12px]">
              {exporting ? <Spinner className="mx-auto h-4 w-4" /> : "تنزيل PNG"}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => exportPng(2, `gameverse-${cfg.title || "image"}-2k.png`)} className="btn-ghost rounded-xl py-2.5 text-[11.5px] font-bold">
              تصدير 2K
            </button>
            <button
              onClick={() => downloadText(JSON.stringify(variation ? { ...cfg, seed: cfg.seed + variation * 7919 } : cfg, null, 2), `gameverse-${cfg.title || "image"}.json`, "application/json")}
              className="btn-ghost rounded-xl py-2.5 text-[11.5px] font-bold"
            >
              تصدير الإعدادات JSON
            </button>
          </div>
          <p className="text-[10.5px] leading-relaxed text-muted">
            المشروع محفوظ تلقائيًا في حسابك (المعرّف الأخير يظهر في «مشاريعي» بالأسفل) ويمكن استعادته وإعادة تصديره في أي وقت.
          </p>
        </div>
      )}
        </>
      )}

      <div className="mt-6">
        <p className="mb-2 flex items-center gap-2 font-display text-[14px] font-bold">
          <Icon name="folder" className="h-4 w-4 text-violet2" /> مشاريعي المحفوظة
        </p>
        <ProjectList
          projects={projects}
          icon="image"
          accent={ACCENT}
          emptyHint="لا صور محفوظة بعد — ولّد صورتك الأولى (4 نقاط)."
          onOpen={(p) => restore(p as never)}
          onDelete={async (id) => {
            await remove(id);
            toast("تم حذف المشروع", "info");
          }}
        />
      </div>
    </ToolShell>
  );
}
