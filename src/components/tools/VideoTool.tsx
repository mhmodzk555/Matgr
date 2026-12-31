"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/appctx";
import type { VideoConfig } from "@/lib/ai";
import { downloadBlob, downloadText, loadImage, previewVideo, recordVideo } from "@/lib/render";
import { playMusic, type Playback } from "@/lib/audio";
import { Badge, Icon, Spinner } from "@/components/ui";
import { Field, GenButton, GenLog, ProjectList, PromptBox, Segmented, ToolShell, runGenerate, useProjects } from "@/components/tools/shared";

const ACCENT = "#a855f7";
const EXAMPLES = [
  "إعلان تشويقي للعبة سباقات نيون في طوكيو",
  "فيديو Shorts عمودي عن تطبيق ذكاء اصطناعي",
  "تريلر سينمائي للعبة عالم مفتوح في الصحراء",
  "فيديو موسيقي لأغنية عن الليل والمدينة",
];

type Res = { config: VideoConfig; engine: string; cost: number; remoteStoryboard?: string; user?: { credits: number } };

async function compressImage(file: File, max = 720): Promise<string> {
  const url = URL.createObjectURL(file);
  const img = await loadImage(url);
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * scale);
  c.height = Math.round(img.naturalHeight * scale);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return c.toDataURL("image/jpeg", 0.72);
}

export default function VideoTool({ onClose }: { onClose: () => void }) {
  const { toast, user, setUser, refreshUser, ai } = useApp();
  const cost = user?.plan === "premium" ? Math.ceil((ai.costs.video ?? 0) / 2) : (ai.costs.video ?? 0);
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<"auto" | VideoConfig["style"]>("auto");
  const [ratio, setRatio] = useState<"16:9" | "9:16" | "1:1">("16:9");
  const [quality, setQuality] = useState<"720p" | "1080p" | "2K">("1080p");
  const [seconds, setSeconds] = useState(20);
  const [images, setImages] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [cfg, setCfg] = useState<VideoConfig | null>(null);
  const [engine, setEngine] = useState("gameverse-local");
  const [remoteStoryboard, setRemoteStoryboard] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewCtl = useRef<{ stop: () => void; restart: () => void } | null>(null);
  const musicRef = useRef<Playback | null>(null);
  const loadedImgs = useRef<Record<string, HTMLImageElement>>({});
  const { projects, reload, remove } = useProjects("video");

  useEffect(
    () => () => {
      previewCtl.current?.stop();
      musicRef.current?.stop();
    },
    [],
  );

  const startPreview = async (config: VideoConfig) => {
    previewCtl.current?.stop();
    musicRef.current?.stop();
    if (!canvasRef.current) return;
    for (const src of config.scenes.map((s) => s.image).filter(Boolean)) {
      if (!loadedImgs.current[src]) {
        try {
          loadedImgs.current[src] = await loadImage(src);
        } catch {
          /* نتجاهل الصورة المعطوبة */
        }
      }
    }
    previewCtl.current = previewVideo(canvasRef.current, config, loadedImgs.current, {
      scale: config.ratio === "9:16" ? 0.3 : 0.36,
      loop: true,
      onTime: (t) => setProgress(t / config.durationSec),
    });
    setPlaying(true);
    if (!muted) startMusic(config);
  };

  const startMusic = (config: VideoConfig) => {
    musicRef.current?.stop();
    try {
      musicRef.current = playMusic(config.soundtrack);
    } catch {
      /* المتصفح لا يدعم الصوت */
    }
  };

  useEffect(() => {
    if (!cfg) return;
    if (muted) musicRef.current?.stop();
    else startMusic(cfg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [muted]);

  const generate = async () => {
    if (prompt.trim().length < 4) {
      toast("اكتب فكرة الفيديو أولًا", "err");
      return;
    }
    setBusy(true);
    setRemoteStoryboard(null);
    previewCtl.current?.stop();
    musicRef.current?.stop();
    setPlaying(false);
    try {
      const r = await runGenerate<Res>(
        "video",
        prompt,
        { style, ratio, quality, seconds, images },
        setLog,
        [
          "analyze prompt → concept, format, pacing",
          "write storyboard + shot list",
          "assign camera moves and transitions",
          "compose soundtrack for the timeline",
          "prepare render pipeline",
        ],
      );
      setCfg(r.config);
      setEngine(r.engine);
      if (r.remoteStoryboard) setRemoteStoryboard(r.remoteStoryboard);
      if (r.user?.credits !== undefined && user) setUser({ ...user, credits: r.user.credits });
      else refreshUser();
      toast(`تم إنشاء الفيديو · خصم ${r.cost} نقطة`, "ok");
      reload();
      setTimeout(() => startPreview(r.config), 60);
    } catch (e) {
      toast(e instanceof Error ? e.message : "فشل التوليد", "err");
    } finally {
      setBusy(false);
    }
  };

  const exportVideo = async () => {
    if (!cfg) return;
    setExporting(true);
    try {
      previewCtl.current?.stop();
      musicRef.current?.stop();
      setPlaying(false);
      const blob = await recordVideo(cfg, loadedImgs.current, setExportProgress);
      downloadBlob(blob, `gameverse-${cfg.title.replace(/\s+/g, "-")}.webm`);
      toast(`تم تصدير الفيديو ${(blob.size / 1024 / 1024).toFixed(1)}MB بصيغة WebM`, "ok");
    } catch (e) {
      toast(e instanceof Error ? e.message : "فشل التصدير", "err");
    } finally {
      setExporting(false);
      setExportProgress(0);
      if (cfg) startPreview(cfg);
    }
  };

  const onFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    setBusy(true);
    try {
      const out: string[] = [];
      for (const f of Array.from(list).slice(0, 4)) {
        if (!f.type.startsWith("image/")) continue;
        out.push(await compressImage(f));
      }
      setImages(out);
      toast(`تمت إضافة ${out.length} صورة إلى المشاهد`, "ok");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolShell title="مولّد الفيديو" en="AI VIDEO GENERATOR" icon="video" accent={ACCENT} onClose={onClose}>
      <PromptBox
        value={prompt}
        onChange={setPrompt}
        accent={ACCENT}
        placeholder="صف الفيديو: الفكرة، الجو العام، الجمهور المستهدف… مثال: إعلان تشويقي 20 ثانية للعبة سباقات نيون"
        examples={EXAMPLES}
      />

      <div className="mt-4 space-y-3">
        <Field label="نوع الفيديو">
          <Segmented
            accent={ACCENT}
            value={style}
            onChange={setStyle}
            options={[
              { id: "auto", label: "تلقائي" },
              { id: "cinematic", label: "سينمائي" },
              { id: "ad", label: "إعلاني" },
              { id: "shorts", label: "Shorts" },
              { id: "music", label: "موسيقي" },
              { id: "trailer", label: "تريلر" },
            ]}
          />
        </Field>
        <Field label="الأبعاد">
          <Segmented
            accent={ACCENT}
            value={ratio}
            onChange={setRatio}
            options={[
              { id: "16:9", label: "16:9 أفقي" },
              { id: "9:16", label: "9:16 عمودي" },
              { id: "1:1", label: "1:1 مربع" },
            ]}
          />
        </Field>
        <Field label="الجودة">
          <Segmented
            accent={ACCENT}
            value={quality}
            onChange={setQuality}
            options={[
              { id: "720p", label: "720p" },
              { id: "1080p", label: "1080p" },
              { id: "2K", label: "2K" },
            ]}
          />
        </Field>
        <Field label="المدة" hint={`${seconds} ثانية`}>
          <input type="range" min={8} max={45} step={1} value={seconds} onChange={(e) => setSeconds(Number(e.target.value))} className="w-full" />
        </Field>

        <Field label="صور من جهازك (اختياري)" hint={`${images.length}/4`}>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
          <button onClick={() => fileRef.current?.click()} className="btn-ghost flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-[12px] font-bold">
            <Icon name="upload" className="h-4 w-4" /> اختيار صور لتضمينها في المشاهد
          </button>
          {images.length > 0 && (
            <div className="mt-2 flex gap-2">
              {images.map((src, i) => (
                <div key={i} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`مرفق ${i + 1}`} className="h-14 w-14 rounded-lg border border-white/12 object-cover" />
                  <button onClick={() => setImages(images.filter((_, x) => x !== i))} className="absolute -left-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-magenta text-[10px] text-black" aria-label="إزالة">
                    <Icon name="x" className="h-3 w-3" strokeWidth={3} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Field>
      </div>

      <div className="mt-4">
        <GenButton busy={busy} onClick={generate} cost={cost} label="إنشاء الفيديو" accent={ACCENT} />
      </div>

      <div className="mt-4">
        <GenLog lines={log} active={busy} />
      </div>

      {cfg && (
        <div className="mt-4 space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-black">
            <canvas ref={canvasRef} className="block w-full" />
            {!playing && (
              <button onClick={() => startPreview(cfg)} className="absolute inset-0 grid place-items-center bg-black/55">
                <span className="grid h-14 w-14 place-items-center rounded-full border border-neon/60 bg-black/70 text-neon pulse-ring">
                  <Icon name="play" className="h-6 w-6" filled strokeWidth={0} />
                </span>
              </button>
            )}
            <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
              <Badge tone="dark">{cfg.ratio}</Badge>
              <Badge tone="violet">{cfg.quality}</Badge>
              <Badge tone="lime">{cfg.durationSec}s</Badge>
            </div>
          </div>

          <div className="h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-l from-violet to-neon" style={{ width: `${Math.min(100, progress * 100)}%` }} />
          </div>

          <div className="flex gap-2">
            <button onClick={() => (playing ? (previewCtl.current?.stop(), musicRef.current?.stop(), setPlaying(false)) : startPreview(cfg))} className="btn-ghost flex-1 rounded-xl py-2.5 text-[12px] font-bold">
              <span className="flex items-center justify-center gap-1.5">
                <Icon name={playing ? "x" : "play"} className="h-4 w-4" filled={!playing} />
                {playing ? "إيقاف المعاينة" : "تشغيل المعاينة"}
              </span>
            </button>
            <button onClick={() => setMuted((m) => !m)} className="btn-ghost rounded-xl px-3 py-2.5 text-[12px] font-bold">
              <Icon name={muted ? "music" : "check"} className="h-4 w-4" />
              <span className="sr-only">الصوت</span>
            </button>
          </div>

          <button onClick={exportVideo} disabled={exporting} className="btn-neon w-full rounded-xl py-3 text-[13px] disabled:opacity-70">
            {exporting ? (
              <span className="flex items-center justify-center gap-2">
                <Spinner className="h-4 w-4" /> جارٍ التصدير… {Math.round(exportProgress * 100)}%
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <Icon name="download" className="h-4 w-4" strokeWidth={2.2} /> تصدير الفيديو (WebM)
              </span>
            )}
          </button>
          {exporting && (
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-lime transition-[width]" style={{ width: `${exportProgress * 100}%` }} />
            </div>
          )}
          <p className="text-[10.5px] leading-relaxed text-muted">
            التصدير يحدث فعليًا في المتصفح عبر MediaRecorder بمدة الفيديو نفسها — لا تخرج من الصفحة أثناء التسجيل.
          </p>

          <div className="panel rounded-2xl p-3.5">
            <p className="mb-2 flex items-center gap-2 font-display text-[13.5px] font-bold">
              <Icon name="layers" className="h-4 w-4 text-violet2" /> لوحة المشاهد ({cfg.scenes.length})
            </p>
            <div className="space-y-2">
              {cfg.scenes.map((s) => (
                <div key={s.index} className="flex items-start gap-2.5 rounded-xl bg-black/35 p-2.5">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg font-mono text-[12px] font-bold text-black" style={{ background: s.palette.accent }}>
                    {s.index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-bold">{s.headline}</p>
                    <p className="text-[11px] text-muted">{s.subline}</p>
                    <p className="mt-1 flex flex-wrap gap-1 font-mono text-[9px] text-muted">
                      <span className="rounded bg-white/8 px-1.5 py-[2px]">{s.motion}</span>
                      <span className="rounded bg-white/8 px-1.5 py-[2px]">{s.transition}</span>
                      <span className="rounded bg-white/8 px-1.5 py-[2px]">{s.duration.toFixed(1)}s</span>
                      {s.image && <span className="rounded bg-neon/20 px-1.5 py-[2px] text-neon">صورتك</span>}
                    </p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2.5 rounded-xl bg-black/35 p-2.5">
              <p className="text-[10.5px] font-bold text-neon">التعليق الصوتي المقترح</p>
              {cfg.voiceover.map((v, i) => (
                <p key={i} className="mt-1 text-[11.5px] leading-relaxed text-cream/70">
                  {i + 1}. {v}
                </p>
              ))}
            </div>
            <button onClick={() => downloadText(JSON.stringify(cfg, null, 2), `storyboard-${cfg.title}.json`, "application/json")} className="btn-ghost mt-2.5 w-full rounded-xl py-2 text-[11.5px] font-bold">
              تنزيل لوحة المشاهد JSON
            </button>
          </div>

          {remoteStoryboard && (
            <div className="rounded-2xl border border-neon/30 bg-neon/[0.07] p-3">
              <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-neon">
                <Icon name="globe" className="h-3.5 w-3.5" /> معالجة إضافية من OpenAI
              </p>
              <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap font-body text-[12px] leading-relaxed text-cream/80">{remoteStoryboard}</pre>
            </div>
          )}
        </div>
      )}

      <div className="mt-6">
        <p className="mb-2 flex items-center gap-2 font-display text-[14px] font-bold">
          <Icon name="folder" className="h-4 w-4 text-violet2" /> فيديوهات محفوظة
        </p>
        <ProjectList
          projects={projects}
          icon="video"
          accent={ACCENT}
          emptyHint="لا فيديوهات محفوظة بعد."
          onOpen={(p) => {
            const c = p.config?.config as VideoConfig | undefined;
            if (!c) return toast("لا يمكن الاستعادة", "err");
            setCfg(c);
            setPrompt(p.prompt);
            setTimeout(() => startPreview(c), 60);
            toast("تمت استعادة المشروع", "ok");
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
