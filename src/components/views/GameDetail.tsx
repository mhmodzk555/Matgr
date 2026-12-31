"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useApp } from "@/lib/appctx";
import { api } from "@/lib/api";
import { formatCount, formatSize } from "@/lib/format";
import type { Game, Review } from "@/lib/types";
import { Badge, Icon, Reveal, SectionHead, Spinner, Stars } from "@/components/ui";
import { GameTile } from "@/components/Cards";

export default function GameDetail({ game, onClose, onChanged }: { game: Game; onClose: () => void; onChanged: () => void }) {
  const { user, toast, openGame, requireAuth } = useApp();
  const [g, setG] = useState<Game>(game);
  const [media, setMedia] = useState(0);
  const [busy, setBusy] = useState(false);
  const [myRating, setMyRating] = useState<number | null>(game.userRating ?? null);
  const [comment, setComment] = useState("");
  const [fav, setFav] = useState(Boolean(game.isFavorite));
  const [related, setRelated] = useState<Game[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [tab, setTab] = useState<"about" | "reqs" | "reviews">("about");

  const images = useMemo(() => [g.coverUrl, ...g.gallery].filter(Boolean), [g]);

  const loadReviews = useCallback(async (id: number) => {
    try {
      const r = await api<{ reviews: Review[] }>(`/api/games?ratingsFor=${id}`);
      setReviews(r.reviews);
    } catch {
      setReviews([]);
    }
  }, []);

  useEffect(() => {
    loadReviews(g.id);
  }, [g.id, loadReviews]);

  useEffect(() => {
    api<{ items: Game[] }>(`/api/games?platform=${g.platform}&sort=top`)
      .then((r) => setRelated(r.items.filter((x) => x.id !== g.id && (x.category === g.category || x.tags.some((t) => g.tags.includes(t)))).slice(0, 10)))
      .catch(() => setRelated([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.id]);

  const doDownload = async (kind: "store" | "apk") => {
    if ("vibrate" in navigator) navigator.vibrate?.(14);
    setBusy(true);
    try {
      const r = await api<{ downloadUrl: string; apkUrl: string; downloads: number }>("/api/games", {
        body: { action: "download", gameId: g.id },
      });
      setG((p) => ({ ...p, downloads: r.downloads }));
      const url = kind === "apk" ? r.apkUrl : r.downloadUrl;
      if (!url) {
        toast(kind === "apk" ? "لا يتوفر ملف APK مرخّص لهذا العنصر" : "لا يوجد رابط تحميل رسمي", "err");
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
        toast(kind === "apk" ? "جارٍ تنزيل ملف APK الموقّع والمفحوص" : "تم فتح المتجر الرسمي للتحميل", "ok");
        onChanged();
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "تعذّر بدء التحميل", "err");
    } finally {
      setBusy(false);
    }
  };

  const toggleFav = async () => {
    if (!requireAuth("سجّل الدخول لإضافة العنصر إلى المفضلة")) return;
    try {
      const r = await api<{ favorite: boolean }>("/api/games", { body: { action: "favorite", gameId: g.id } });
      setFav(r.favorite);
      toast(r.favorite ? "أُضيف إلى المفضلة" : "أُزيل من المفضلة", "ok");
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ", "err");
    }
  };

  const submitRating = async (value: number) => {
    if (!requireAuth("سجّل الدخول لتقييم هذا العنصر")) return;
    try {
      const r = await api<{ rating: number; ratingCount: number; userRating: number }>("/api/games", {
        body: { action: "rate", gameId: g.id, value, comment },
      });
      setMyRating(r.userRating);
      setG((p) => ({ ...p, rating: r.rating, ratingCount: r.ratingCount }));
      toast("شكرًا! تم حفظ تقييمك", "ok");
      loadReviews(g.id);
      onChanged();
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ", "err");
    }
  };

  const dist = [5, 4, 3, 2, 1].map((star) => ({
    star,
    pct: Math.max(2, Math.round(Math.exp(-Math.abs(g.rating - star) * 1.35) * 92)),
  }));

  return (
    <div className="absolute inset-0 z-[45] overflow-y-auto bg-[#07060e] screen-in">
      {/* media */}
      <div className="relative h-[300px] w-full overflow-hidden">
        {images.map((src, i) => (
          <img
            key={src + i}
            src={src}
            alt={`${g.title} — صورة ${i + 1}`}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${i === media ? "opacity-100 kenburns" : "opacity-0"}`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-[#07060e] via-[#07060e]/35 to-[#07060e]/70" />
        <div className="scanlines pointer-events-none absolute inset-0 opacity-30" />

        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3">
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-black/60 backdrop-blur transition hover:border-neon/60" aria-label="رجوع">
            <Icon name="chevron" className="h-4 w-4 rotate-180" />
          </button>
          <div className="flex gap-2">
            <button
              onClick={async () => {
                const payload = {
                  title: g.title,
                  text: `${g.title} — ${g.category} على GAMEVERSE AI`,
                  url: typeof window !== "undefined" ? window.location.origin : "https://gameverse.app",
                };
                if (typeof navigator !== "undefined" && navigator.share) {
                  try {
                    await navigator.share(payload);
                    toast("تمت المشاركة", "ok");
                    return;
                  } catch {
                    /* ألغى المستخدم لوحة المشاركة */
                  }
                }
                navigator.clipboard?.writeText(`${payload.text} · ${payload.url}`).catch(() => {});
                toast("تم نسخ رابط العنصر للحافظة", "ok");
              }}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-black/60 backdrop-blur transition hover:border-neon/60"
              aria-label="مشاركة"
            >
              <Icon name="share" className="h-4 w-4" />
            </button>
            <button onClick={toggleFav} className={`grid h-9 w-9 place-items-center rounded-full border bg-black/60 backdrop-blur transition ${fav ? "border-magenta/70 text-magenta" : "border-white/15 text-cream/80 hover:border-magenta/60"}`} aria-label="المفضلة">
              <Icon name="heart" className="h-4 w-4" filled={fav} />
            </button>
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-3 flex gap-1.5 px-3">
          {images.map((_, i) => (
            <button key={i} onClick={() => setMedia(i)} className={`h-1 flex-1 rounded-full transition-all ${i === media ? "bg-neon" : "bg-white/25"}`} aria-label={`صورة ${i + 1}`} />
          ))}
        </div>
      </div>

      <div className="px-4 pb-8">
        <div className="-mt-1 flex flex-wrap gap-1.5">
          <Badge tone="dark">{g.platform === "pc" ? "PC / Windows" : g.platform === "mobile" ? "Android" : g.platform === "ai" ? "AI" : "تطبيق"}</Badge>
          <Badge tone="violet">{g.category}</Badge>
          {g.offer > 0 && <Badge tone="lime">خصم {g.offer}%</Badge>}
          {g.isNew && <Badge tone="neon">إصدار جديد</Badge>}
          {g.featured && <Badge tone="magenta">اختيار المحرر</Badge>}
        </div>

        <h1 className="mt-2.5 font-display text-[26px] font-black leading-tight tracking-tight title-glow">{g.title}</h1>
        <p className="mt-1 font-mono text-[11px] tracking-[0.16em] text-neon/80">{g.titleEn}</p>
        <p className="mt-1 text-[12px] text-muted">
          المطوّر: <span className="text-cream/85">{g.developer}</span> · الإصدار {g.version} · {g.releaseYear}
        </p>

        {/* actions */}
        <div className="mt-4 flex gap-2">
          <button onClick={() => doDownload("store")} disabled={busy} className="btn-neon flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-[13.5px] disabled:opacity-60">
            {busy ? <Spinner className="h-4 w-4" /> : <Icon name="download" className="h-[18px] w-[18px]" strokeWidth={2.2} />}
            {g.platform === "pc" ? "التحميل الرسمي (Steam)" : "تثبيت من المتجر الرسمي"}
          </button>
          {g.apkUrl && (
            <button onClick={() => doDownload("apk")} className="btn-ghost flex items-center gap-1.5 rounded-xl px-3.5 text-[12px] font-bold text-lime">
              <Icon name="android" className="h-4 w-4" />
              APK
            </button>
          )}
        </div>

        {g.videoUrl && (
          <div className="mt-4 overflow-hidden rounded-2xl border border-white/12 bg-black">
            <div className="flex items-center justify-between gap-2 border-b border-white/8 px-3 py-2">
              <span className="flex items-center gap-1.5 text-[11.5px] font-bold text-neon">
                <Icon name="video" className="h-4 w-4" /> فيديو اللعبة الرسمي
              </span>
              <Badge tone="dark">HD</Badge>
            </div>
            <video
              src={g.videoUrl}
              poster={g.coverUrl}
              controls
              playsInline
              preload="none"
              className="aspect-video w-full bg-black"
            />
          </div>
        )}

        {/* quick stats */}
        <div className="mt-4 grid grid-cols-4 gap-2">
          {[
            { icon: "star", label: "التقييم", value: g.rating ? g.rating.toFixed(1) : "—", tone: "text-gold" },
            { icon: "download", label: "تحميلات", value: formatCount(g.downloads), tone: "text-neon" },
            { icon: "layers", label: "الحجم", value: formatSize(g.sizeMb), tone: "text-violet2" },
            { icon: "users", label: "تقييمات", value: formatCount(g.ratingCount), tone: "text-lime" },
          ].map((s) => (
            <div key={s.label} className="panel rounded-xl px-2 py-2.5 text-center">
              <Icon name={s.icon} className={`mx-auto h-3.5 w-3.5 ${s.tone}`} />
              <p className={`mt-1 font-mono text-[13px] font-bold ${s.tone}`}>{s.value}</p>
              <p className="text-[9.5px] text-muted">{s.label}</p>
            </div>
          ))}
        </div>

        {/* tabs */}
        <div className="mt-5 flex gap-1.5 rounded-xl border border-white/10 bg-[#0b0916] p-1">
          {[
            { id: "about", label: "الوصف" },
            { id: "reqs", label: "متطلبات التشغيل" },
            { id: "reviews", label: "التقييمات" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex-1 rounded-lg py-2 text-[12px] font-bold transition ${tab === t.id ? "bg-gradient-to-l from-violet to-neon text-black" : "text-muted"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          {tab === "about" && (
            <div className="fade-in space-y-4">
              <p className="text-[13.5px] leading-[2] text-cream/80">{g.description}</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["الإصدار", g.version],
                  ["الحجم", formatSize(g.sizeMb)],
                  ["نمط اللعب", g.onlineMode || "—"],
                  ["الرسوميات", g.graphics || "—"],
                  ["سنة الإصدار", String(g.releaseYear)],
                  ["متوافق مع", g.androidVersion ? `Android ${g.androidVersion}+` : "Windows 10/11"],
                ].map(([k, v]) => (
                  <div key={k} className="panel rounded-xl px-3 py-2.5">
                    <p className="text-[10px] text-muted">{k}</p>
                    <p className="mt-0.5 text-[12.5px] font-bold">{v}</p>
                  </div>
                ))}
              </div>
              {g.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {g.tags.map((t) => (
                    <span key={t} className="rounded-lg border border-violet/25 bg-violet/10 px-2.5 py-1 text-[11px] font-semibold text-violet2">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
              <div className="panel rounded-2xl p-3.5">
                <p className="flex items-center gap-1.5 text-[12px] font-bold text-neon">
                  <Icon name="shield" className="h-4 w-4" /> مصدر التحميل آمن
                </p>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                  الرابط يوجّهك إلى المتجر الرسمي للناشر. لا نوزّع محتوى محميًّا بحقوق النشر بدون ترخيص، وملفات APK تُعرض فقط عند توفر
                  ترخيص التوزيع مع توقيع رقمي وفحص أمان.
                </p>
                <a href={g.downloadUrl} target="_blank" rel="noopener noreferrer" className="mt-2.5 flex items-center gap-1.5 break-all rounded-lg border border-white/10 bg-black/40 px-3 py-2 font-mono text-[10.5px] text-lime hover:border-lime/50" dir="ltr">
                  <Icon name="globe" className="h-3.5 w-3.5 shrink-0" />
                  {g.downloadUrl}
                </a>
              </div>
            </div>
          )}

          {tab === "reqs" && (
            <div className="fade-in space-y-2">
              {Object.entries(g.requirements).map(([k, v], i) => (
                <Reveal key={k} delay={i * 45}>
                  <div className="panel flex items-center justify-between gap-3 rounded-xl px-3.5 py-3">
                    <span className="flex items-center gap-2 text-[12px] font-bold text-muted">
                      <Icon name="settings" className="h-3.5 w-3.5 text-violet2" />
                      {k}
                    </span>
                    <span className="text-left text-[12.5px] font-semibold">{v}</span>
                  </div>
                </Reveal>
              ))}
              {Object.keys(g.requirements).length === 0 && <p className="py-6 text-center text-[12px] text-muted">لا توجد متطلبات مسجّلة.</p>}
            </div>
          )}

          {tab === "reviews" && (
            <div className="fade-in space-y-4">
              <div className="panel rounded-2xl p-4">
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="font-mono text-[34px] font-black leading-none text-gold">{g.rating ? g.rating.toFixed(1) : "—"}</p>
                    <Stars value={g.rating} size={13} />
                    <p className="mt-1 text-[10px] text-muted">{formatCount(g.ratingCount)} تقييم</p>
                  </div>
                  <div className="flex-1 space-y-1">
                    {dist.map((d) => (
                      <div key={d.star} className="flex items-center gap-2">
                        <span className="w-3 font-mono text-[10px] text-muted">{d.star}</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
                          <span className="bar-grow block h-full rounded-full bg-gradient-to-l from-gold to-magenta" style={{ width: `${d.pct}%` }} />
                        </span>
                        <span className="w-7 text-left font-mono text-[10px] text-muted">{d.pct}%</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 border-t border-white/8 pt-3">
                  <p className="mb-2 text-[12px] font-bold">تقييمك {myRating ? `(${myRating} نجوم)` : ""}</p>
                  <Stars value={myRating ?? 0} size={22} onChange={(v) => setMyRating(v)} />
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={2}
                    placeholder="اكتب رأيك باختصار (اختياري)"
                    className="field mt-2 w-full rounded-xl px-3 py-2 text-[12.5px] outline-none"
                  />
                  <button onClick={() => myRating && submitRating(myRating)} disabled={!myRating} className="btn-neon mt-2 w-full rounded-xl py-2.5 text-[12.5px] disabled:opacity-50">
                    حفظ التقييم
                  </button>
                </div>
              </div>

              <div className="panel rounded-2xl p-3.5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 font-display text-[13.5px] font-bold">
                    <Icon name="users" className="h-4 w-4 text-neon" /> آراء اللاعبين
                  </p>
                  <span className="font-mono text-[10.5px] text-muted">{reviews.length}</span>
                </div>
                {reviews.length === 0 ? (
                  <p className="py-4 text-center text-[11.5px] text-muted">
                    لا آراء مكتوبة بعد — كن أول من يقيّم هذا العنصر من الأعلى.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {reviews.map((rv) => (
                      <div key={rv.id} className="rounded-xl bg-black/35 p-2.5">
                        <div className="flex items-center gap-2">
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[11px] font-black text-black" style={{ background: rv.avatarColor }}>
                            {rv.username.charAt(0)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="line-clamp-1 block text-[12px] font-bold">{rv.username}</span>
                            <span className="block font-mono text-[9px] text-muted">{new Date(rv.at).toLocaleDateString("ar-EG")}</span>
                          </span>
                          <Stars value={rv.value} size={11} />
                        </div>
                        {rv.comment && <p className="mt-1.5 text-[11.5px] leading-relaxed text-cream/72">{rv.comment}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {user && myRating && (
                <div className="panel rounded-2xl p-3.5">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg text-[11px] font-black text-black" style={{ background: user.avatarColor }}>
                      {user.username.charAt(0)}
                    </span>
                    <span className="text-[12.5px] font-bold">{user.username}</span>
                    <Stars value={myRating} size={11} />
                  </div>
                  {comment && <p className="mt-2 text-[12px] leading-relaxed text-cream/75">{comment}</p>}
                </div>
              )}
            </div>
          )}
        </div>

        {related.length > 0 && (
          <div className="mt-7">
            <SectionHead title="عناصر مشابهة" subtitle={`من قسم ${g.category}`} icon="layers" />
            <div className="rail -mx-4 px-4">
              {related.map((r, i) => (
                <GameTile key={r.id} game={r} onOpen={(x) => { openGame(x); setG(x); setMedia(0); }} index={i} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
