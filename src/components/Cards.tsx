"use client";

import { useEffect, useRef, useState } from "react";
import { formatCount, formatSize } from "@/lib/format";
import type { Game, ProjectKind } from "@/lib/types";
import { Badge, Icon, Stars } from "@/components/ui";

export function Cover({ src, alt, className = "", ratio = "aspect-[4/5]" }: { src: string; alt: string; className?: string; ratio?: string }) {
  return (
    <div className={`thumb relative overflow-hidden bg-[#120e22] ${ratio} ${className}`}>
      {src ? (
        <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="grid h-full w-full place-items-center bg-gradient-to-br from-violet/25 to-neon/10 text-muted">
          <Icon name="image" className="h-7 w-7" />
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07050f] via-transparent to-transparent opacity-90" />
    </div>
  );
}

export function GameTile({ game, onOpen, index = 0 }: { game: Game; onOpen: (g: Game) => void; index?: number }) {
  return (
    <button
      onClick={() => onOpen(game)}
      className="card-lift group w-[142px] shrink-0 overflow-hidden rounded-2xl border border-white/8 bg-[#0d0a19] text-right"
      style={{ transitionDelay: `${index * 20}ms` }}
    >
      <div className="relative">
        <Cover src={game.coverUrl} alt={game.title} ratio="aspect-[4/5]" />
        <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
          {game.offer > 0 && <Badge tone="lime">−{game.offer}%</Badge>}
          {game.isNew && <Badge tone="neon">جديد</Badge>}
          {game.featured && <Badge tone="magenta">مميز</Badge>}
        </div>
        <div className="absolute bottom-1.5 right-2 left-2 flex items-center justify-between">
          <span className="rounded-md bg-black/70 px-1.5 py-[2px] text-[9.5px] font-bold text-neon backdrop-blur">{formatSize(game.sizeMb)}</span>
          <span className="flex items-center gap-[3px] rounded-md bg-black/70 px-1.5 py-[2px] text-[9.5px] font-bold text-gold backdrop-blur">
            <Icon name="star" className="h-2.5 w-2.5" filled strokeWidth={0} />
            {game.rating || "—"}
          </span>
        </div>
      </div>
      <div className="p-2.5">
        <h3 className="line-clamp-1 font-display text-[13px] font-extrabold leading-tight">{game.title}</h3>
        <p className="mt-0.5 line-clamp-1 text-[10.5px] text-muted">{game.category}</p>
      </div>
    </button>
  );
}

export function GameRow({ game, onOpen, rank, right }: { game: Game; onOpen: (g: Game) => void; rank?: number; right?: React.ReactNode }) {
  return (
    <div className="panel card-lift flex items-center gap-3 rounded-2xl p-2.5">
      {rank !== undefined && (
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg font-mono text-[15px] font-bold ${
            rank < 3 ? "bg-gradient-to-br from-gold to-magenta text-black" : "bg-white/6 text-muted"
          }`}
        >
          {rank + 1}
        </span>
      )}
      <button onClick={() => onOpen(game)} className="flex min-w-0 flex-1 items-center gap-3 text-right">
        <Cover src={game.coverUrl} alt={game.title} ratio="aspect-square" className="h-14 w-14 shrink-0 rounded-xl" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-1 block font-display text-[13.5px] font-bold">{game.title}</span>
          <span className="mt-0.5 line-clamp-1 block text-[11px] text-muted">
            {game.category} · {game.developer}
          </span>
          <span className="mt-1 flex items-center gap-2 text-[10.5px] text-muted">
            <span className="flex items-center gap-[3px] text-gold">
              <Icon name="star" className="h-3 w-3" filled strokeWidth={0} />
              {game.rating || "—"}
            </span>
            <span className="flex items-center gap-[3px]">
              <Icon name="download" className="h-3 w-3 text-neon" />
              {formatCount(game.downloads)}
            </span>
            <span className="flex items-center gap-[3px]">
              <Icon name="layers" className="h-3 w-3 text-violet2" />
              {formatSize(game.sizeMb)}
            </span>
          </span>
        </span>
      </button>
      {right ?? (
        <button onClick={() => onOpen(game)} className="shrink-0 rounded-xl border border-neon/35 bg-neon/10 px-3 py-2 text-[11.5px] font-bold text-neon transition hover:bg-neon/20">
          عرض
        </button>
      )}
    </div>
  );
}

export function HeroCarousel({ items, onOpen }: { items: Game[]; onOpen: (g: Game) => void }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => {
    if (paused || items.length < 2) return;
    timer.current = window.setInterval(() => setI((p) => (p + 1) % items.length), 4600);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [paused, items.length]);
  if (!items.length) return null;
  const g = items[i % items.length];
  return (
    <div
      className="relative overflow-hidden rounded-[26px] border border-white/10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div className="relative h-[300px] w-full">
        {items.slice(0, 8).map((it, idx) => (
          <div
            key={it.id}
            className="absolute inset-0 transition-opacity duration-[900ms]"
            style={{ opacity: idx === i % Math.min(items.length, 8) ? 1 : 0 }}
            aria-hidden={idx !== i}
          >
            <img src={it.coverUrl} alt={it.title} className={`h-full w-full object-cover ${idx === i ? "kenburns" : ""}`} />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-[#06050d] via-[#06050d]/55 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-l from-[#06050d]/85 via-transparent to-transparent" />
        <div className="scanlines pointer-events-none absolute inset-0 opacity-40" />
      </div>

      <div className="absolute inset-x-0 bottom-0 p-4">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <Badge tone="magenta">
            <Icon name="bolt" className="h-3 w-3" filled strokeWidth={0} />
            مُقترح لك
          </Badge>
          {g.offer > 0 && <Badge tone="lime">خصم {g.offer}%</Badge>}
          <Badge tone="dark">{g.platform === "pc" ? "PC" : g.platform === "mobile" ? "Android" : g.platform === "ai" ? "AI" : "تطبيق"}</Badge>
        </div>
        <h2 className="font-display text-[24px] font-black leading-tight tracking-tight title-glow">{g.title}</h2>
        <p className="mt-0.5 font-mono text-[10.5px] tracking-[0.16em] text-neon/85">{g.titleEn}</p>
        <p className="mt-2 line-clamp-2 max-w-[38ch] text-[12.5px] leading-relaxed text-cream/70">{g.description}</p>
        <div className="mt-3 flex items-center gap-2">
          <button onClick={() => onOpen(g)} className="btn-neon flex-1 rounded-xl px-4 py-2.5 text-[13px]">
            <span className="flex items-center justify-center gap-1.5">
              <Icon name="download" className="h-4 w-4" strokeWidth={2.2} />
              تثبيت / تحميل
            </span>
          </button>
          <div className="flex items-center gap-1.5 rounded-xl border border-white/12 bg-black/45 px-2.5 py-2.5">
            <Stars value={g.rating} size={11} />
            <span className="font-mono text-[11px] font-bold text-gold">{g.rating || "—"}</span>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5">
          {items.slice(0, Math.min(items.length, 8)).map((it, idx) => (
            <button
              key={it.id}
              onClick={() => setI(idx)}
              aria-label={`شريحة ${idx + 1}`}
              className={`h-[3px] rounded-full transition-all duration-500 ${idx === i % Math.min(items.length, 8) ? "w-7 bg-neon" : "w-3 bg-white/25 hover:bg-white/45"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ToolCard({
  kind,
  title,
  en,
  desc,
  icon,
  cost,
  accent,
  onOpen,
}: {
  kind: ProjectKind;
  title: string;
  en: string;
  desc: string;
  icon: string;
  cost: number;
  accent: string;
  onOpen: (k: ProjectKind) => void;
}) {
  return (
    <button
      onClick={() => onOpen(kind)}
      className="card-lift group relative w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0c0a17] p-4 text-right"
    >
      <span
        className="absolute -left-8 -top-10 h-28 w-28 rounded-full opacity-25 blur-2xl transition-opacity duration-500 group-hover:opacity-60"
        style={{ background: accent }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/12 bg-black/50" style={{ color: accent }}>
          <Icon name={icon} className="h-[22px] w-[22px]" strokeWidth={1.8} />
        </span>
        <span className="rounded-full border border-white/10 bg-black/45 px-2 py-[3px] font-mono text-[10px] font-bold text-lime">{cost} نقطة</span>
      </div>
      <h3 className="relative mt-3 font-display text-[15px] font-extrabold">{title}</h3>
      <p className="relative font-mono text-[9.5px] tracking-[0.18em] text-muted">{en}</p>
      <p className="relative mt-2 text-[12px] leading-relaxed text-cream/60">{desc}</p>
      <span className="relative mt-3 flex items-center gap-1 text-[11.5px] font-bold" style={{ color: accent }}>
        افتح الأداة
        <Icon name="chevron" className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-1" />
      </span>
    </button>
  );
}

export function Stat({ label, value, icon, tone = "text-neon" }: { label: string; value: React.ReactNode; icon: string; tone?: string }) {
  return (
    <div className="panel rounded-2xl px-3 py-3 text-center">
      <Icon name={icon} className={`mx-auto h-4 w-4 ${tone}`} />
      <p className={`mt-1.5 font-mono text-[17px] font-bold ${tone}`}>{value}</p>
      <p className="text-[10.5px] text-muted">{label}</p>
    </div>
  );
}
