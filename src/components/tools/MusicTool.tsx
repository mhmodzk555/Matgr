"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/appctx";
import type { MusicConfig } from "@/lib/ai";
import { downloadBlob, downloadText } from "@/lib/render";
import { musicDuration, playMusic, renderMusicWav, type Playback } from "@/lib/audio";
import { Badge, Chip, Icon, Spinner } from "@/components/ui";
import { Field, GenButton, GenLog, ProjectList, PromptBox, Segmented, ToolShell, runGenerate, useProjects } from "@/components/tools/shared";

const ACCENT = "#e0339a";
const EXAMPLES = [
  "أغنية خليجية حماسية عن الصحراء والطموح",
  "مهرجان مصري عن الصحاب والليل",
  "أغنية تركية حزينة بمقام الحجاز عن الفراق",
  "مقطع Lo-Fi هادئ للدراسة",
  "أغنية روك ملحمية للعبة فيديو",
];
const STYLES = ["auto", "خليجي", "مهرجانات/شعبي", "تراب/راب", "تركي/أناضولي", "روك/ملحمي", "Lo-Fi هادئ", "بوب/إلكتروني", "إعلاني"];
const DIALECTS = ["auto", "فصحى", "مصرية", "خليجية", "شامية", "تركية"];

type Res = { config: MusicConfig; remoteLyrics?: string; engine: string; cost: number; user?: { credits: number } };

export default function MusicTool({ onClose }: { onClose: () => void }) {
  const { toast, user, setUser, refreshUser, ai } = useApp();
  const cost = user?.plan === "premium" ? Math.ceil((ai.costs.music ?? 0) / 2) : (ai.costs.music ?? 0);
  const [prompt, setPrompt] = useState("");
  const [dialect, setDialect] = useState("auto");
  const [style, setStyle] = useState("auto");
  const [seconds, setSeconds] = useState(32);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [cfg, setCfg] = useState<MusicConfig | null>(null);
  const [remoteLyrics, setRemoteLyrics] = useState<string | null>(null);
  const [engine, setEngine] = useState("gameverse-local");
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [exporting, setExporting] = useState(false);
  const playRef = useRef<Playback | null>(null);
  const vizRef = useRef<HTMLCanvasElement>(null);
  const { projects, reload, remove } = useProjects("music");

  useEffect(() => () => playRef.current?.stop(), []);

  const stop = () => {
    playRef.current?.stop();
    playRef.current = null;
    setPlaying(false);
    setProgress(0);
  };

  const play = (config: MusicConfig) => {
    stop();
    try {
      const pb = playMusic(config, () => {
        setPlaying(false);
        setProgress(0);
      });
      playRef.current = pb;
      setPlaying(true);
      const started = performance.now();
      const dur = musicDuration(config);
      const tick = () => {
        if (!playRef.current) return;
        const p = Math.min(1, (performance.now() - started) / 1000 / dur);
        setProgress(p);
        const cv = vizRef.current;
        if (cv) {
          const ctx = cv.getContext("2d")!;
          const data = new Uint8Array(pb.analyser.frequencyBinCount);
          pb.analyser.getByteFrequencyData(data);
          ctx.clearRect(0, 0, cv.width, cv.height);
          const bars = 44;
          const bw = cv.width / bars;
          for (let i = 0; i < bars; i++) {
            const v = data[Math.floor((i / bars) * data.length * 0.7)] / 255;
            const h = Math.max(2, v * cv.height);
            const grad = ctx.createLinearGradient(0, cv.height - h, 0, cv.height);
            grad.addColorStop(0, ACCENT);
            grad.addColorStop(1, "#22d3ee");
            ctx.fillStyle = grad;
            ctx.fillRect(i * bw + 1, cv.height - h, bw - 2, h);
          }
        }
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } catch (e) {
      toast(e instanceof Error ? e.message : "تعذّر التشغيل", "err");
    }
  };

  const generate = async () => {
    if (prompt.trim().length < 4) {
      toast("اكتب موضوع الأغنية أو وصف الموسيقى", "err");
      return;
    }
    setBusy(true);
    setRemoteLyrics(null);
    stop();
    try {
      const r = await runGenerate<Res>(
        "music",
        prompt,
        { dialect, style, seconds },
        setLog,
        [
          "analyze prompt → dialect, genre, mood",
          "write original lyrics (verse / chorus)",
          "select maqam + tempo + instrumentation",
          "compose melody, bass line and percussion",
          "render audio graph",
        ],
      );
      setCfg(r.config);
      setEngine(r.engine);
      if (r.remoteLyrics) setRemoteLyrics(r.remoteLyrics);
      if (r.user?.credits !== undefined && user) setUser({ ...user, credits: r.user.credits });
      else refreshUser();
      toast(`تم تأليف الأغنية · خصم ${r.cost} نقطة`, "ok");
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "فشل التوليد", "err");
    } finally {
      setBusy(false);
    }
  };

  const exportWav = async () => {
    if (!cfg) return;
    setExporting(true);
    try {
      const blob = await renderMusicWav(cfg);
      downloadBlob(blob, `gameverse-${cfg.title.replace(/\s+/g, "-")}.wav`);
      toast("تم تنزيل الملف الصوتي WAV", "ok");
    } catch (e) {
      toast(e instanceof Error ? e.message : "فشل التصدير", "err");
    } finally {
      setExporting(false);
    }
  };

  const lyricsText = () => {
    if (!cfg) return "";
    const head = `${cfg.title}\nنمط: ${cfg.style} · لهجة: ${cfg.dialect} · مقام: ${cfg.scaleName} · ${cfg.bpm} BPM\nتوليد: GameVerse AI (${engine})\n${"=".repeat(42)}\n\n`;
    return head + cfg.lyrics.map((s) => `[${s.section}]\n${s.lines.join("\n")}\n`).join("\n");
  };

  return (
    <ToolShell title="مولّد الموسيقى" en="AI MUSIC GENERATOR" icon="music" accent={ACCENT} onClose={onClose}>
      <PromptBox
        value={prompt}
        onChange={setPrompt}
        accent={ACCENT}
        placeholder="اكتب موضوع الأغنية أو وصف اللحن… مثال: أغنية خليجية عن الطموح بإيقاع سريع"
        examples={EXAMPLES}
      />

      <div className="mt-4 space-y-3">
        <Field label="اللهجة">
          <div className="flex gap-1.5 rounded-xl border border-white/10 bg-black/40 p-1">
            {DIALECTS.map((d) => (
              <button
                key={d}
                onClick={() => setDialect(d)}
                className={`flex-1 rounded-lg px-1 py-2 text-[10.5px] font-bold transition ${dialect === d ? "text-black" : "text-muted"}`}
                style={dialect === d ? { background: `linear-gradient(120deg, ${ACCENT}, #a855f7)` } : undefined}
              >
                {d === "auto" ? "تلقائي" : d}
              </button>
            ))}
          </div>
        </Field>

        <Field label="النمط الموسيقي">
          <div className="rail -mx-1 px-1">
            {STYLES.map((s) => (
              <Chip key={s} active={style === s} onClick={() => setStyle(s)}>
                {s === "auto" ? "تلقائي" : s}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="المدة" hint={`${seconds} ثانية`}>
          <input type="range" min={12} max={90} step={2} value={seconds} onChange={(e) => setSeconds(Number(e.target.value))} className="w-full" />
        </Field>
      </div>

      <div className="mt-4">
        <GenButton busy={busy} onClick={generate} cost={cost} label="تأليف الأغنية" accent={ACCENT} />
      </div>

      <div className="mt-4">
        <GenLog lines={log} active={busy} />
      </div>

      {cfg && (
        <div className="mt-4 space-y-3">
          <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-gradient-to-br from-[#2a0a22] via-[#120a1c] to-[#08131a] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-[19px] font-black leading-tight">{cfg.title}</h3>
                <p className="font-mono text-[9.5px] tracking-[0.16em] text-muted">{engine.toUpperCase()}</p>
              </div>
              <Badge tone="magenta">{cfg.style}</Badge>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <Badge tone="neon">{cfg.bpm} BPM</Badge>
              <Badge tone="gold">مقام {cfg.scaleName}</Badge>
              <Badge tone="violet">لهجة {cfg.dialect}</Badge>
              <Badge tone="lime">{musicDuration(cfg).toFixed(0)} ثانية</Badge>
              <Badge tone="dark">{cfg.sections.length} مقطع</Badge>
            </div>

            <canvas ref={vizRef} width={620} height={90} className="mt-3 h-[70px] w-full rounded-xl bg-black/45" />

            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/50">
              <div className="h-full rounded-full bg-gradient-to-l from-magenta to-neon transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
            </div>

            <div className="mt-3 flex gap-2">
              <button onClick={() => (playing ? stop() : play(cfg))} className="btn-neon flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-[13px]">
                <Icon name={playing ? "x" : "play"} className="h-4 w-4" filled={!playing} strokeWidth={2} />
                {playing ? "إيقاف" : "تشغيل الأغنية"}
              </button>
              <button onClick={exportWav} disabled={exporting} className="btn-ghost flex items-center gap-1.5 rounded-xl px-3.5 text-[12px] font-bold text-neon">
                {exporting ? <Spinner className="h-4 w-4" /> : <Icon name="download" className="h-4 w-4" />}
                WAV
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-black/40 px-3 py-2">
                <p className="text-[9.5px] text-muted">سرعة الإيقاع (تعديل محلي مجاني)</p>
                <input
                  type="range"
                  min={Math.max(60, cfg.bpm - 40)}
                  max={cfg.bpm + 40}
                  value={cfg.bpm}
                  onChange={(e) => setCfg({ ...cfg, bpm: Number(e.target.value) })}
                  className="mt-1 w-full"
                />
                <p className="font-mono text-[11px] font-bold" style={{ color: ACCENT }}>
                  {cfg.bpm} BPM
                </p>
              </div>
              <div className="rounded-xl bg-black/40 px-3 py-2">
                <p className="text-[9.5px] text-muted">الآلات</p>
                <p className="mt-1 text-[11px] leading-relaxed text-cream/80">
                  ليد: <span className="font-mono">{cfg.instruments.lead}</span>
                  <br />
                  باص: <span className="font-mono">{cfg.instruments.bass}</span>
                </p>
              </div>
            </div>
          </div>

          {/* lyrics */}
          <div className="panel rounded-2xl p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 font-display text-[14px] font-bold">
                <Icon name="wand" className="h-4 w-4" style={{ color: ACCENT }} /> الكلمات المؤلَّفة
              </p>
              <div className="flex gap-1.5">
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(lyricsText()).catch(() => {});
                    toast("تم نسخ الكلمات", "ok");
                  }}
                  className="rounded-lg border border-white/12 px-2 py-1 text-[10.5px] font-bold text-muted hover:text-neon"
                >
                  نسخ
                </button>
                <button
                  onClick={() => downloadText(lyricsText(), `lyrics-${cfg.title}.txt`)}
                  className="rounded-lg border border-white/12 px-2 py-1 text-[10.5px] font-bold text-muted hover:text-neon"
                >
                  تنزيل TXT
                </button>
              </div>
            </div>
            <div className="space-y-3">
              {cfg.lyrics.map((s, i) => (
                <div key={i} className="rounded-xl border-r-2 bg-black/30 px-3 py-2.5" style={{ borderColor: i % 2 ? ACCENT : "#22d3ee" }}>
                  <p className="mb-1 text-[10px] font-bold tracking-wide text-muted">[{s.section}]</p>
                  {s.lines.map((l, j) => (
                    <p key={j} className="text-[13px] leading-[2] text-cream/90" dir={cfg.dialect === "تركية" ? "ltr" : "rtl"} style={{ textAlign: cfg.dialect === "تركية" ? "left" : "right" }}>
                      {l}
                    </p>
                  ))}
                </div>
              ))}
            </div>
            {remoteLyrics && (
              <div className="mt-3 rounded-xl border border-neon/30 bg-neon/[0.07] p-3">
                <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-neon">
                  <Icon name="globe" className="h-3.5 w-3.5" /> نسخة مزوّد OpenAI
                </p>
                <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap font-body text-[12px] leading-relaxed text-cream/80">{remoteLyrics}</pre>
              </div>
            )}
          </div>

          {/* score */}
          <details className="panel rounded-2xl p-3.5">
            <summary className="cursor-pointer text-[12.5px] font-bold text-neon">عرض النوتة الرقمية (Score JSON)</summary>
            <pre className="mt-2 max-h-48 overflow-auto rounded-xl bg-black/60 p-3 font-mono text-[10px] leading-relaxed text-lime/85" dir="ltr">
              {JSON.stringify({ bpm: cfg.bpm, root: cfg.root, scale: cfg.scaleName, sections: cfg.sections.map((s) => ({ name: s.name, bars: s.bars, notes: s.melody.length, bass: s.bass.length, drums: s.drums.length })) }, null, 2)}
            </pre>
            <button onClick={() => downloadText(JSON.stringify(cfg, null, 2), `score-${cfg.title}.json`, "application/json")} className="btn-ghost mt-2 w-full rounded-xl py-2 text-[11.5px] font-bold">
              تنزيل النوتة الكاملة JSON
            </button>
          </details>
        </div>
      )}

      <div className="mt-6">
        <p className="mb-2 flex items-center gap-2 font-display text-[14px] font-bold">
          <Icon name="folder" className="h-4 w-4 text-violet2" /> أغانٍ محفوظة
        </p>
        <ProjectList
          projects={projects}
          icon="music"
          accent={ACCENT}
          emptyHint="لا أغانٍ محفوظة بعد."
          onOpen={(p) => {
            const c = p.config?.config as MusicConfig | undefined;
            if (!c) return toast("لا يمكن الاستعادة", "err");
            stop();
            setCfg(c);
            setPrompt(p.prompt);
            toast("تمت استعادة الأغنية", "ok");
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
