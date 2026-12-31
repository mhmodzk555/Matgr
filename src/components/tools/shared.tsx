"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/appctx";
import type { Project, ProjectKind } from "@/lib/types";
import { Icon, Spinner } from "@/components/ui";

export function ToolShell({
  title,
  en,
  icon,
  accent,
  onClose,
  children,
}: {
  title: string;
  en: string;
  icon: string;
  accent: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { user } = useApp();
  return (
    <div className="absolute inset-0 z-[45] flex flex-col bg-[#07060e] screen-in">
      <header className="relative z-10 flex items-center gap-3 border-b border-white/8 bg-[#0a0814]/95 px-3 py-3 backdrop-blur">
        <button onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/12 bg-black/40 transition hover:border-neon/50" aria-label="رجوع">
          <Icon name="chevron" className="h-4 w-4 rotate-180" />
        </button>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-black/50" style={{ color: accent }}>
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-1 font-display text-[15px] font-black leading-tight">{title}</h2>
          <p className="font-mono text-[9px] tracking-[0.16em] text-muted">{en}</p>
        </div>
        <span className="shrink-0 rounded-lg border border-lime/30 bg-lime/10 px-2 py-1 font-mono text-[11px] font-bold text-lime">
          {user ? `${user.credits} نقطة` : "ضيف"}
        </span>
      </header>
      <div className="screen flex-1 px-4 py-4">{children}</div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[11.5px] font-bold text-cream/80">{label}</span>
        {hint && <span className="text-[10px] text-muted">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  accent = "#22d3ee",
}: {
  options: { id: T; label: string; icon?: string }[];
  value: T;
  onChange: (v: T) => void;
  accent?: string;
}) {
  return (
    <div className="flex gap-1 rounded-xl border border-white/10 bg-black/40 p-1">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`flex flex-1 items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-[11.5px] font-bold transition-all ${
            value === o.id ? "text-black" : "text-muted hover:text-cream"
          }`}
          style={value === o.id ? { background: `linear-gradient(120deg, ${accent}, ${accent}bb)` } : undefined}
        >
          {o.icon && <Icon name={o.icon} className="h-3.5 w-3.5" />}
          <span className="truncate">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function PromptBox({
  value,
  onChange,
  placeholder,
  examples,
  accent,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  examples: string[];
  accent: string;
}) {
  return (
    <div>
      <div className="field rounded-2xl p-3">
        <div className="mb-2 flex items-center gap-1.5">
          <Icon name="wand" className="h-4 w-4" style={{ color: accent }} />
          <span className="text-[11.5px] font-bold">الوصف النصي</span>
          <span className="mr-auto font-mono text-[10px] text-muted">{value.length}/600</span>
        </div>
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, 600))}
          rows={4}
          placeholder={placeholder}
          className="w-full resize-none bg-transparent text-[13px] leading-relaxed outline-none"
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {examples.map((ex) => (
          <button
            key={ex}
            onClick={() => onChange(ex)}
            className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[10.5px] text-muted transition hover:border-neon/40 hover:text-neon"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}

export function GenLog({ lines, active }: { lines: string[]; active: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: "smooth" });
  }, [lines]);
  if (!lines.length && !active) return null;
  return (
    <div ref={ref} className="relative max-h-[150px] overflow-y-auto rounded-2xl border border-neon/20 bg-black/70 p-3 font-mono text-[11px] leading-relaxed" dir="ltr">
      <div className="mb-1 flex items-center gap-1.5 text-neon/70">
        <span className="h-2 w-2 rounded-full bg-magenta" />
        <span className="h-2 w-2 rounded-full bg-gold" />
        <span className="h-2 w-2 rounded-full bg-lime" />
        <span className="ml-2 text-[10px] tracking-widest">GAMEVERSE-AI ENGINE</span>
      </div>
      {lines.map((l, i) => (
        <p key={i} className="fade-in text-cream/75">
          <span className="text-neon/60">›</span> {l}
        </p>
      ))}
      {active && <p className="text-lime">› <span className="blink">▊</span></p>}
    </div>
  );
}

export function GenButton({
  busy,
  onClick,
  cost,
  label,
  accent,
  disabled,
}: {
  busy: boolean;
  onClick: () => void;
  cost: number;
  label: string;
  accent: string;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={busy || disabled}
      className="relative w-full overflow-hidden rounded-2xl py-3.5 text-[14px] font-black text-black transition-all disabled:opacity-55"
      style={{ background: `linear-gradient(120deg, ${accent}, #ffffff22 60%, ${accent})`, boxShadow: `0 16px 40px -18px ${accent}` }}
    >
      <span className="relative flex items-center justify-center gap-2">
        {busy ? <Spinner className="h-4 w-4" /> : <Icon name="sparkles" className="h-[18px] w-[18px]" strokeWidth={2.2} />}
        {busy ? "جارٍ التوليد…" : `${label} · ${cost} نقطة`}
      </span>
    </button>
  );
}

export function useProjects(kind: ProjectKind) {
  const { user } = useApp();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setProjects([]);
      return;
    }
    setLoading(true);
    try {
      const r = await api<{ items: Project[] }>(`/api/projects?kind=${kind}`);
      setProjects(r.items);
    } catch {
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, [kind, user]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (id: number) => {
    await api(`/api/projects?id=${id}`, { method: "DELETE" });
    setProjects((p) => p.filter((x) => x.id !== id));
  };

  return { projects, loading, reload: load, remove };
}

export function ProjectList({
  projects,
  onOpen,
  onDelete,
  icon,
  accent,
  emptyHint,
}: {
  projects: Project[];
  onOpen: (p: Project) => void;
  onDelete: (id: number) => void;
  icon: string;
  accent: string;
  emptyHint: string;
}) {
  if (!projects.length) return <p className="rounded-2xl border border-dashed border-white/12 px-4 py-5 text-center text-[11.5px] text-muted">{emptyHint}</p>;
  return (
    <div className="space-y-2">
      {projects.map((p) => (
        <div key={p.id} className="panel flex items-center gap-3 rounded-2xl p-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-black/50" style={{ color: accent }}>
            <Icon name={icon} className="h-4 w-4" />
          </span>
          <button onClick={() => onOpen(p)} className="min-w-0 flex-1 text-right">
            <p className="line-clamp-1 text-[12.5px] font-bold">{p.title}</p>
            <p className="line-clamp-1 text-[10.5px] text-muted">{p.prompt}</p>
            <p className="mt-0.5 font-mono text-[9.5px] text-muted">
              {new Date(p.createdAt).toLocaleDateString("ar-EG")} · {p.engine}
            </p>
          </button>
          <button onClick={() => onDelete(p.id)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 text-muted transition hover:border-magenta/50 hover:text-magenta" aria-label="حذف">
            <Icon name="trash" className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

/** يشغّل التوليد على الخادم مع سجل تقدّم حيّ */
export async function runGenerate<T>(
  kind: ProjectKind,
  prompt: string,
  options: Record<string, unknown>,
  setLog: (updater: (prev: string[]) => string[]) => void,
  stages: string[],
): Promise<T> {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.([10, 40, 10]);
  setLog(() => []);
  const timers: number[] = [];
  stages.forEach((s, i) => {
    timers.push(window.setTimeout(() => setLog((prev) => [...prev, s]), 180 + i * 340));
  });
  try {
    const res = await api<T>("/api/ai", { body: { kind, prompt, options } });
    timers.forEach(clearTimeout);
    setLog((prev) => [...prev, `done · engine=${(res as { engine?: string }).engine ?? "gameverse-local"} · cost=${(res as { cost?: number }).cost ?? 0} credits`]);
    return res;
  } catch (err) {
    timers.forEach(clearTimeout);
    setLog((prev) => [...prev, `error · ${err instanceof Error ? err.message : "unknown"}`]);
    throw err;
  }
}
