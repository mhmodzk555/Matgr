"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/lib/appctx";
import { api } from "@/lib/api";
import { formatCount } from "@/lib/format";
import type { Bootstrap, Game } from "@/lib/types";
import { Badge, CountUp, Icon, Reveal, SectionHead, Spinner } from "@/components/ui";
import { GameRow, GameTile, HeroCarousel, Stat, ToolCard } from "@/components/Cards";

const SECTIONS = [
  { key: "pc", title: "ألعاب الكمبيوتر", en: "PC GAMING", icon: "desktop", tone: "#22d3ee", tab: "games" as const, filter: ["pc"] },
  { key: "mobile", title: "ألعاب الجوال", en: "MOBILE / APK", icon: "android", tone: "#b6ff3d", tab: "games" as const, filter: ["mobile"] },
  { key: "mix", title: "التطبيقات والمتنوع", en: "MIX APPS", icon: "grid", tone: "#a855f7", tab: "apps" as const, filter: ["mix"] },
  { key: "ai", title: "تطبيقات الذكاء الاصطناعي", en: "AI APPS", icon: "sparkles", tone: "#e0339a", tab: "apps" as const, filter: ["ai"] },
];

const TOOLS = [
  { kind: "game" as const, title: "صانع الألعاب", en: "AI GAME CREATOR", desc: "صف لعبتك بالكلمات واحصل على كود حقيقي قابل للعب مع شخصيات ومراحل وعوالم.", icon: "gamepad", cost: 15, accent: "#22d3ee" },
  { kind: "video" as const, title: "مولّد الفيديو", en: "AI VIDEO GENERATOR", desc: "فيديوهات سينمائية وإعلانية وShorts من نص أو صور، بجودة حتى 2K.", icon: "video", cost: 12, accent: "#a855f7" },
  { kind: "music" as const, title: "مولّد الموسيقى", en: "AI MUSIC GENERATOR", desc: "أغانٍ أصلية بالكلمات والألحان بلهجات عربية وتركية وأنماط متعددة.", icon: "music", cost: 8, accent: "#e0339a" },
  { kind: "image" as const, title: "مولّد الصور", en: "AI IMAGE GENERATOR", desc: "أغلفة وشعارات وصور مصغرة من وصف نصي، ومحرّر كامل لصورك وخلفياتك.", icon: "image", cost: 4, accent: "#b6ff3d" },
];

export default function Home({ data }: { data: Bootstrap; onRefresh: () => void }) {
  const { openGame, openTool, setTab, setPlatformFilter, query, setQuery, ai } = useApp();
  const [results, setResults] = useState<Game[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [focus, setFocus] = useState(false);
  const debounce = useRef<number | null>(null);

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    if (!query.trim()) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounce.current = window.setTimeout(async () => {
      try {
        const r = await api<{ items: Game[] }>(`/api/games?q=${encodeURIComponent(query.trim())}&sort=top`);
        setResults(r.items);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 260);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [query]);

  const offersLine = useMemo(
    () => data.offers.map((o) => `${o.title} — خصم ${o.offer}%`).join("   ✦   "),
    [data.offers],
  );

  const goSection = (s: (typeof SECTIONS)[number]) => {
    setPlatformFilter(s.filter);
    setTab(s.tab);
  };

  return (
    <div className="px-4 pt-1">
      {/* ------------------------------ search ------------------------------ */}
      <div className="relative">
        <div className="field flex items-center gap-2.5 rounded-2xl px-3.5 py-3">
          <Icon name="search" className="h-[18px] w-[18px] shrink-0 text-neon" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocus(true)}
            onBlur={() => setTimeout(() => setFocus(false), 180)}
            placeholder="ابحث عن لعبة أو تطبيق أو أداة ذكاء اصطناعي…"
            className="w-full bg-transparent text-[13.5px] font-medium outline-none"
            aria-label="بحث"
          />
          {query && (
            <button onClick={() => setQuery("")} className="text-muted hover:text-magenta" aria-label="مسح البحث">
              <Icon name="x" className="h-4 w-4" />
            </button>
          )}
        </div>

        {focus && query.trim() && (
          <div className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-[58vh] overflow-y-auto rounded-2xl border border-violet/25 bg-[#0b0916]/98 p-2 shadow-[0_30px_60px_-20px_rgba(0,0,0,.9)] backdrop-blur-xl">
            {loading && (
              <p className="flex items-center justify-center gap-2 py-6 text-[12px] text-muted">
                <Spinner className="h-4 w-4" /> جارٍ البحث…
              </p>
            )}
            {!loading && results && results.length === 0 && (
              <p className="py-6 text-center text-[12px] text-muted">لا نتائج مطابقة — جرّب اسمًا آخر.</p>
            )}
            {!loading &&
              results?.map((g) => (
                <button
                  key={g.id}
                  onMouseDown={() => {
                    openGame(g);
                    setQuery("");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-right transition hover:bg-white/6"
                >
                  <img src={g.coverUrl} alt="" className="h-10 w-10 rounded-lg object-cover" loading="lazy" />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 block text-[13px] font-bold">{g.title}</span>
                    <span className="block text-[10.5px] text-muted">
                      {g.category} · {g.platform === "pc" ? "PC" : g.platform === "mobile" ? "Android" : g.platform === "ai" ? "AI" : "تطبيق"}
                    </span>
                  </span>
                  <Icon name="chevron" className="h-4 w-4 text-muted" />
                </button>
              ))}
          </div>
        )}
      </div>

      {/* ------------------------------- hero ------------------------------- */}
      <div className="mt-4">
        <Reveal>
          <HeroCarousel items={data.featured.length ? data.featured : data.top} onOpen={openGame} />
        </Reveal>
      </div>

      {/* ------------------------------ sections ----------------------------- */}
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        {SECTIONS.map((s, i) => (
          <Reveal key={s.key} delay={i * 70}>
            <button
              onClick={() => goSection(s)}
              className="card-lift group relative h-[104px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0c0a17] p-3 text-right"
            >
              <span className="absolute -bottom-6 -left-4 h-20 w-20 rounded-full opacity-25 blur-xl transition-opacity group-hover:opacity-60" style={{ background: s.tone }} />
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-black/45" style={{ color: s.tone }}>
                <Icon name={s.icon} className="h-[18px] w-[18px]" />
              </span>
              <span className="relative mt-2.5 block font-display text-[13.5px] font-extrabold leading-tight">{s.title}</span>
              <span className="relative mt-0.5 block font-mono text-[9px] tracking-[0.16em] text-muted">{s.en}</span>
              <span className="relative mt-1.5 flex items-center gap-1 text-[10.5px] font-bold" style={{ color: s.tone }}>
                {data.counts[s.key as keyof typeof data.counts]} عنصر
                <Icon name="chevron" className="h-3 w-3" />
              </span>
            </button>
          </Reveal>
        ))}
      </div>

      {/* ------------------------------ offers bar --------------------------- */}
      <Reveal className="mt-5">
        <div className="marquee-host relative overflow-hidden rounded-2xl border border-lime/25 bg-lime/[0.06] py-2.5">
          <div className="marquee-track gap-6 whitespace-nowrap px-4 font-mono text-[11.5px] font-bold text-lime">
            <span>{offersLine || "عروض جديدة قريبًا"}</span>
            <span aria-hidden="true">{offersLine || "عروض جديدة قريبًا"}</span>
          </div>
          <span className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#0c0a17] to-transparent" />
          <span className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#0c0a17] to-transparent" />
        </div>
      </Reveal>

      {/* ------------------------------ AI studio ---------------------------- */}
      <div className="mt-7">
        <SectionHead
          title="أدوات الذكاء الاصطناعي"
          subtitle="أربع أدوات تنتج ملفات حقيقية قابلة للتنزيل"
          icon="sparkles"
          action={
            <button onClick={() => setTab("studio")} className="flex items-center gap-1 text-[11.5px] font-bold text-neon hover:underline">
              كل الأدوات <Icon name="chevron" className="h-3.5 w-3.5" />
            </button>
          }
        />
        <div className="grid grid-cols-2 gap-2.5">
          {TOOLS.map((t, i) => (
            <Reveal key={t.kind} delay={i * 60}>
              <ToolCard {...t} cost={ai.costs[t.kind] ?? t.cost} onOpen={openTool} />
            </Reveal>
          ))}
        </div>
      </div>

      {/* ------------------------------ suggested ---------------------------- */}
      {data.suggested.length > 0 && (
        <div className="mt-7">
          <SectionHead
            title="مقترح لك"
            subtitle="مبني على مفضلتك وتقييماتك وسجل تحميلاتك"
            icon="sparkles"
            action={<Badge tone="neon">تخصيص ذكي</Badge>}
          />
          <div className="rail -mx-4 px-4">
            {data.suggested.map((g, i) => (
              <GameTile key={g.id} game={g} onOpen={openGame} index={i} />
            ))}
          </div>
        </div>
      )}

      {/* -------------------------------- latest ----------------------------- */}
      <div className="mt-7">
        <SectionHead title="أحدث الإضافات" subtitle="جديد المتجر هذا الأسبوع" icon="clock" />
        <div className="rail -mx-4 px-4">
          {data.latest.map((g, i) => (
            <GameTile key={g.id} game={g} onOpen={openGame} index={i} />
          ))}
        </div>
      </div>

      {/* --------------------------------- top -------------------------------- */}
      <div className="mt-7">
        <SectionHead title="الأكثر تحميلاً" subtitle="ترتيب حسب عدد التحميلات" icon="trending" />
        <div className="space-y-2">
          {data.top.slice(0, 6).map((g, i) => (
            <Reveal key={g.id} delay={i * 50}>
              <GameRow game={g} onOpen={openGame} rank={i} />
            </Reveal>
          ))}
        </div>
      </div>

      {/* -------------------------------- offers ------------------------------ */}
      <div className="mt-7">
        <SectionHead title="عروض وتحديثات جديدة" subtitle="خصومات محدودة وإصدارات جديدة" icon="bolt" />
        <div className="rail -mx-4 px-4">
          {data.offers.map((g) => (
            <button
              key={g.id}
              onClick={() => openGame(g)}
              className="card-lift relative w-[210px] shrink-0 overflow-hidden rounded-2xl border border-white/10 text-right"
            >
              <img src={g.coverUrl} alt={g.title} loading="lazy" className="h-[112px] w-full object-cover" />
              <span className="absolute right-2 top-2 rounded-lg bg-lime px-2 py-[3px] font-mono text-[12px] font-black text-black">−{g.offer}%</span>
              <span className="block bg-[#0d0a19] p-2.5">
                <span className="line-clamp-1 block font-display text-[13px] font-bold">{g.title}</span>
                <span className="mt-1 flex items-center justify-between text-[10.5px] text-muted">
                  <span>{g.category}</span>
                  <span className="flex items-center gap-1 text-neon">
                    <Icon name="download" className="h-3 w-3" />
                    {formatCount(g.downloads)}
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>

        <div className="mt-3 space-y-2">
          {data.announcements.slice(0, 3).map((a, i) => (
            <Reveal key={a.id} delay={i * 60}>
              <div className="panel flex items-start gap-3 rounded-2xl p-3">
                <span className="mt-[2px] grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-neon/25 bg-neon/10 text-neon">
                  <Icon name={a.type === "offer" ? "bolt" : a.type === "update" ? "layers" : "bell"} className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-[13px] font-bold">{a.title}</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{a.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      {/* -------------------------------- stats ------------------------------- */}
      <div className="mt-7">
        <SectionHead title="المتجر بالأرقام" subtitle="بيانات مباشرة من قاعدة البيانات" icon="layers" />
        <div className="grid grid-cols-4 gap-2">
          <Stat label="ألعاب PC" value={<CountUp to={data.counts.pc} />} icon="desktop" tone="text-neon" />
          <Stat label="ألعاب جوال" value={<CountUp to={data.counts.mobile} />} icon="android" tone="text-lime" />
          <Stat label="تطبيقات" value={<CountUp to={data.counts.mix} />} icon="grid" tone="text-violet2" />
          <Stat label="أدوات AI" value={<CountUp to={data.counts.ai} />} icon="sparkles" tone="text-magenta" />
        </div>
      </div>

      {/* ------------------------------ AI apps ------------------------------- */}
      <div className="mt-7">
        <SectionHead title="تطبيقات الذكاء الاصطناعي" subtitle="أدوات جاهزة للتثبيت من المتجر" icon="sparkles" />
        <div className="rail -mx-4 px-4">
          {data.aiApps.map((g, i) => (
            <GameTile key={g.id} game={g} onOpen={openGame} index={i} />
          ))}
        </div>
      </div>

      <Reveal className="mt-8">
        <div className="relative overflow-hidden rounded-2xl border border-violet/25 bg-gradient-to-br from-violet/18 via-[#0b0916] to-neon/10 p-5 text-center">
          <div className="grid-drift pointer-events-none absolute inset-0 opacity-[0.18]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.5) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.5) 1px,transparent 1px)", backgroundSize: "30px 30px" }} />
          <Badge tone="neon" className="relative">إصدار أندرويد قابل للتثبيت</Badge>
          <h3 className="relative mt-3 font-display text-[19px] font-black leading-snug">
            ثبّت GAMEVERSE AI على هاتفك
          </h3>
          <p className="relative mx-auto mt-2 max-w-[40ch] text-[12.5px] leading-relaxed text-cream/70">
            التطبيق يعمل كـ PWA كاملة: أضفه إلى الشاشة الرئيسية من قائمة المتصفح ليشتغل بدون شريط عنوان، أو غلّفه إلى APK
            عبر Capacitor/Bubblewrap من لوحة التحكم.
          </p>
          <InstallButton />
        </div>
      </Reveal>
    </div>
  );
}

function InstallButton() {
  const [deferred, setDeferred] = useState<{ prompt: () => Promise<{ outcome: string }> } | null>(null);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferred(e as unknown as { prompt: () => Promise<{ outcome: string }> });
      setSupported(true);
    };
    window.addEventListener("beforeinstallprompt", handler);
    if (window.matchMedia("(display-mode: standalone)").matches) setSupported(true);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!supported && !deferred)
    return (
      <p className="relative mt-3 text-[11px] text-muted">
        على Chrome لأندرويد: القائمة ⋮ ← «إضافة إلى الشاشة الرئيسية»
      </p>
    );

  return (
    <button
      onClick={async () => {
        if (deferred) await deferred.prompt();
      }}
      className="btn-neon relative mt-4 rounded-xl px-5 py-2.5 text-[13px]"
    >
      <span className="flex items-center gap-2">
        <Icon name="download" className="h-4 w-4" strokeWidth={2.2} />
        تثبيت التطبيق على الجهاز
      </span>
    </button>
  );
}
