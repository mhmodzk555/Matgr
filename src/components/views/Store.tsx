"use client";

import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/lib/appctx";
import { api } from "@/lib/api";
import { formatCount } from "@/lib/format";
import type { Bootstrap, Game } from "@/lib/types";
import { Badge, Chip, Empty, Icon, Reveal, Spinner } from "@/components/ui";
import { GameRow } from "@/components/Cards";

const GROUPS = {
  games: [
    {
      id: "pc",
      title: "القسم الأول · ألعاب الكمبيوتر PC",
      en: "PC GAMING — روابط تحميل رسمية وآمنة",
      desc: "اكتشف ألعاب الكمبيوتر وحمّلها من المتاجر الرسمية: صور وفيديوهات، وصف كامل، حجم اللعبة، متطلبات التشغيل، التصنيف والتقييم ورابط التحميل الرسمي.",
      icon: "desktop",
      tone: "#22d3ee",
    },
    {
      id: "mobile",
      title: "القسم الثاني · ألعاب الجوال Mobile",
      en: "ANDROID — APK موثوق عند توفر الترخيص",
      desc: "أكشن وحرب، عالم مفتوح، سيارات، استراتيجية، محاكاة، أوفلاين وأونلاين وثلاثية الأبعاد — مع معلومات الإصدار والحجم والتوافق.",
      icon: "android",
      tone: "#b6ff3d",
    },
  ],
  apps: [
    {
      id: "mix",
      title: "القسم الثالث · التطبيقات والمتنوع MIX",
      en: "APPS & UTILITIES",
      desc: "تطبيقات أندرويد، تصميم ومونتاج، أدوات الهاتف، الإنترنت، مشغلات الوسائط، أدوات المطورين والمحاكيات.",
      icon: "grid",
      tone: "#a855f7",
    },
    {
      id: "ai",
      title: "تطبيقات الذكاء الاصطناعي",
      en: "AI APPLICATIONS",
      desc: "تطبيقات وأدوات ذكاء اصطناعي تعمل داخل منظومة GameVerse ومتصلة باستوديو التوليد.",
      icon: "sparkles",
      tone: "#e0339a",
    },
  ],
} as const;

const SORTS = [
  { id: "new", label: "الأحدث" },
  { id: "top", label: "الأكثر تحميلاً" },
  { id: "rating", label: "الأعلى تقييمًا" },
  { id: "size", label: "الأكبر حجمًا" },
];

export default function Store({ data, mode }: { data: Bootstrap; mode: "games" | "apps" }) {
  const { openGame, platformFilter, setPlatformFilter, query, setQuery } = useApp();
  const groups = GROUPS[mode];
  const [active, setActive] = useState<string>(groups[0].id);
  const [cat, setCat] = useState("الكل");
  const [sort, setSort] = useState("new");
  const [conn, setConn] = useState("الكل");
  const [gfx, setGfx] = useState("الكل");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [items, setItems] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [limit, setLimit] = useState(12);

  useEffect(() => {
    if (platformFilter.length === 1 && groups.some((g) => g.id === platformFilter[0])) {
      setActive(platformFilter[0]);
    } else if (!groups.some((g) => g.id === active)) {
      setActive(groups[0].id);
    }
    setCat("الكل");
    setConn("الكل");
    setGfx("الكل");
    setLimit(12);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, platformFilter.join(",")]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const params = new URLSearchParams({ platform: active, sort });
    if (query.trim()) params.set("q", query.trim());
    api<{ items: Game[] }>(`/api/games?${params}`)
      .then((r) => alive && setItems(r.items))
      .catch(() => alive && setItems([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [active, sort, query]);

  const cats = useMemo(() => ["الكل", ...Array.from(new Set(items.map((i) => i.category)))], [items]);
  const conns = useMemo(() => ["الكل", ...Array.from(new Set(items.map((i) => i.onlineMode).filter(Boolean)))], [items]);
  const gfxs = useMemo(() => ["الكل", ...Array.from(new Set(items.map((i) => i.graphics).filter(Boolean)))], [items]);

  const filtered = useMemo(() => {
    return items.filter(
      (i) =>
        (cat === "الكل" || i.category === cat) &&
        (conn === "الكل" || i.onlineMode === conn) &&
        (gfx === "الكل" || i.graphics === gfx),
    );
  }, [items, cat, conn, gfx]);

  const group = groups.find((g) => g.id === active)!;
  const shown = filtered.slice(0, limit);

  return (
    <div className="px-4 pt-1">
      {/* segmented sections */}
      <div className="flex gap-2 rounded-2xl border border-white/10 bg-[#0b0916] p-1.5">
        {groups.map((g) => (
          <button
            key={g.id}
            onClick={() => {
              setActive(g.id);
              setPlatformFilter([g.id]);
              setCat("الكل");
              setLimit(12);
            }}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-[12px] font-extrabold transition-all duration-300 ${
              active === g.id ? "text-black" : "text-muted hover:text-cream"
            }`}
            style={active === g.id ? { background: `linear-gradient(120deg, ${g.tone}, ${g.tone}aa)` } : undefined}
          >
            <Icon name={g.icon} className="h-4 w-4" strokeWidth={2} />
            {g.id === "pc" ? "كمبيوتر PC" : g.id === "mobile" ? "جوال Mobile" : g.id === "mix" ? "تطبيقات MIX" : "ذكاء AI"}
          </button>
        ))}
      </div>

      {/* section banner */}
      <Reveal className="mt-4">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0c0a17] p-4">
          <span className="absolute -left-10 -top-12 h-36 w-36 rounded-full opacity-25 blur-2xl" style={{ background: group.tone }} />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-[16px] font-black leading-tight">{group.title}</h2>
              <p className="mt-0.5 font-mono text-[9.5px] tracking-[0.14em]" style={{ color: group.tone }}>
                {group.en}
              </p>
            </div>
            <Badge tone="dark">{filtered.length} عنصر</Badge>
          </div>
          <p className="relative mt-2.5 text-[12px] leading-relaxed text-cream/65">{group.desc}</p>

          <div className="relative mt-3 flex flex-wrap gap-1.5">
            <Badge tone="neon">
              <Icon name="shield" className="h-3 w-3" /> روابط رسمية
            </Badge>
            <Badge tone="lime">
              <Icon name="check" className="h-3 w-3" /> فحص أمان
            </Badge>
            {active === "mobile" && (
              <Badge tone="violet">
                <Icon name="android" className="h-3 w-3" /> APK عند الترخيص
              </Badge>
            )}
            <Badge tone="gold">
              <Icon name="trending" className="h-3 w-3" /> {formatCount(filtered.reduce((s, i) => s + i.downloads, 0))} تحميل
            </Badge>
          </div>
        </div>
      </Reveal>

      {/* search + sort */}
      <div className="mt-4 flex items-center gap-2">
        <div className="field flex flex-1 items-center gap-2 rounded-xl px-3 py-2.5">
          <Icon name="search" className="h-4 w-4 shrink-0 text-neon" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`ابحث داخل ${active === "pc" ? "ألعاب PC" : active === "mobile" ? "ألعاب الجوال" : active === "mix" ? "التطبيقات" : "أدوات AI"}…`}
            className="w-full bg-transparent text-[12.5px] outline-none"
          />
        </div>
        <button
          onClick={() => setView(view === "grid" ? "list" : "grid")}
          className="btn-ghost grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl"
          aria-label="تبديل طريقة العرض"
        >
          <Icon name={view === "grid" ? "filter" : "grid"} className="h-4 w-4" />
        </button>
      </div>

      <div className="rail mt-3 -mx-4 px-4">
        {SORTS.map((s) => (
          <Chip key={s.id} active={sort === s.id} onClick={() => setSort(s.id)}>
            {s.label}
          </Chip>
        ))}
      </div>

      {cats.length > 2 && (
        <div className="rail mt-2 -mx-4 px-4">
          {cats.map((c) => (
            <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
              {c}
            </Chip>
          ))}
        </div>
      )}

      {conns.length > 2 && (
        <div className="rail mt-2 -mx-4 px-4">
          {conns.map((c) => (
            <Chip key={c} active={conn === c} onClick={() => setConn(c)} icon="globe">
              {c}
            </Chip>
          ))}
        </div>
      )}

      {gfxs.length > 2 && (
        <div className="rail mt-2 -mx-4 px-4">
          {gfxs.map((c) => (
            <Chip key={c} active={gfx === c} onClick={() => setGfx(c)} icon="layers">
              {c}
            </Chip>
          ))}
        </div>
      )}

      {/* results */}
      <div className="mt-4">
        {loading ? (
          <div className="grid grid-cols-2 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton h-[220px] rounded-2xl" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <Empty title="لا عناصر مطابقة للفلاتر" hint="جرّب تغيير التصنيف أو مسح البحث لعرض كل المحتوى المتوفر في هذا القسم." icon="search" />
        ) : view === "grid" ? (
          <div className="grid grid-cols-2 gap-2.5">
            {shown.map((g, i) => (
              <Reveal key={g.id} delay={(i % 6) * 45}>
                <GridTile game={g} onOpen={openGame} tone={group.tone} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {shown.map((g, i) => (
              <Reveal key={g.id} delay={(i % 6) * 40}>
                <GameRow game={g} onOpen={openGame} />
              </Reveal>
            ))}
          </div>
        )}
      </div>

      {filtered.length > limit && (
        <button
          onClick={() => setLimit((l) => l + 12)}
          className="btn-ghost mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-[13px] font-bold"
        >
          {loading ? <Spinner className="h-4 w-4" /> : <Icon name="plus" className="h-4 w-4" />}
          عرض المزيد ({filtered.length - limit} متبقٍ)
        </button>
      )}

      <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[10.5px] leading-relaxed text-muted">
        <Icon name="shield" className="h-3.5 w-3.5 text-neon" />
        كل روابط التحميل تُوجّه إلى المتاجر الرسمية (Steam / Google Play) أو إلى ملفات APK موقّعة ومفحوصة.
      </p>
    </div>
  );
}

function GridTile({ game, onOpen, tone }: { game: Game; onOpen: (g: Game) => void; tone: string }) {
  return (
    <button onClick={() => onOpen(game)} className="card-lift group w-full overflow-hidden rounded-2xl border border-white/8 bg-[#0d0a19] text-right">
      <div className="relative">
        <img src={game.coverUrl} alt={game.title} loading="lazy" className="h-[132px] w-full object-cover transition-transform duration-700 group-hover:scale-[1.07]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d0a19] via-transparent to-transparent" />
        <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
          {game.offer > 0 && <Badge tone="lime">−{game.offer}%</Badge>}
          {game.isNew && <Badge tone="neon">جديد</Badge>}
        </div>
        {game.apkUrl && (
          <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-[2px] font-mono text-[9px] font-bold" style={{ color: tone }}>
            APK
          </span>
        )}
        <span className="absolute bottom-2 left-2 rounded-md bg-black/75 px-1.5 py-[2px] text-[9.5px] font-bold text-gold">
          ★ {game.rating || "—"}
        </span>
      </div>
      <div className="p-2.5">
        <h3 className="line-clamp-1 font-display text-[13px] font-extrabold">{game.title}</h3>
        <p className="mt-0.5 line-clamp-1 text-[10.5px] text-muted">{game.category}</p>
        <p className="mt-1.5 flex items-center justify-between font-mono text-[9.5px] text-muted">
          <span className="flex items-center gap-1">
            <Icon name="download" className="h-3 w-3" style={{ color: tone }} />
            {formatCount(game.downloads)}
          </span>
          <span>{game.sizeMb >= 1000 ? `${(game.sizeMb / 1024).toFixed(1)}GB` : `${game.sizeMb}MB`}</span>
        </p>
      </div>
    </button>
  );
}
