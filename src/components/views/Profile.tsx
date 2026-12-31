import { Component, type ReactNode, useCallback, useEffect, useState } from "react";
import { useApp } from "@/lib/appctx";
import { api } from "@/lib/api";
import { downloadBlob } from "@/lib/render";
import type { Bootstrap, Game, Project } from "@/lib/types";
import { Badge, Empty, Icon, Reveal, SectionHead, Sheet, Spinner, Stars } from "@/components/ui";
import { GameRow } from "@/components/Cards";
import { ShamcashModal, type ShamcashPackageKey } from "@/components/ShamcashModal";

const SHAMCASH_RECEIVE_ACCOUNT = "e97b85eb60808bec76dfe9a9e6955434";

type MeData = {
  user?: {
    id: number;
    username: string;
    email: string;
    plan: string;
    credits: number;
    role: string;
    avatarColor: string;
    bio: string;
    createdAt: string;
  };
  favorites: { at: string; game: Game }[];
  downloads: { at: string; game: Game }[];
  ratings: { at: string; value: number; comment: string; game: Game }[];
  projects: Project[];
  creditLogs: { id: number; delta: number; reason: string; at: string }[];
  orders: { id: number; kind: string; label: string; credits: number; amount: number; status: string; at: string }[];
};

type ShamcashSelection = {
  key: ShamcashPackageKey;
  label: string;
  amount: number;
};

class ModalBoundary extends Component<{ children: ReactNode; onReset: () => void }, { error: string | null }> {
  state = { error: null as string | null };

  static getDerivedStateFromError(err: unknown) {
    return { error: err instanceof Error ? err.message : "خطأ في نافذة شام كاش" };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-magenta/40 bg-[#120d22] p-5 text-center">
            <p className="font-display text-[15px] font-bold text-magenta">تعذر فتح نافذة شام كاش</p>
            <p className="mt-2 font-mono text-[11px] text-cream/75" dir="ltr">
              {this.state.error}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ error: null });
                this.props.onReset();
              }}
              className="btn-neon mt-4 w-full rounded-xl py-2.5 text-[12.5px]"
            >
              إغلاق
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function achievements(me: MeData, plan: string) {
  const list = [
    { title: "جامع المفضلة", icon: "heart", need: 3, now: me.favorites.length },
    { title: "ناقد المحتوى", icon: "star", need: 3, now: me.ratings.length },
    { title: "مستكشف المتجر", icon: "download", need: 3, now: me.downloads.length },
    { title: "صانع بالذكاء", icon: "sparkles", need: 1, now: me.projects.length },
    { title: "مبدع محترف", icon: "wand", need: 5, now: me.projects.length },
    { title: "عضو Premium", icon: "crown", need: 1, now: plan === "premium" ? 1 : 0 },
  ];
  return list.map((a) => ({ ...a, done: a.now >= a.need }));
}

const PACKS = [
  { id: "c100", label: "100 نقطة", credits: 100, price: 3 },
  { id: "c400", label: "400 + 60 هدية", credits: 460, price: 10 },
  { id: "c1200", label: "1200 + 300 هدية", credits: 1500, price: 25 },
];

function getShamcashPackMeta(packId: string, label: string, price: number): ShamcashSelection {
  if (packId === "c100") return { key: "credits_100", label, amount: price };
  if (packId === "c400") return { key: "credits_460", label, amount: price };
  return { key: "credits_1500", label, amount: price };
}

export default function Profile({ onRefresh }: { data: Bootstrap; onRefresh: () => void }) {
  const { user, setUser, openAuth, openGame, openTool, toast, setTab, requireAuth } = useApp();
  const [me, setMe] = useState<MeData | null>(null);
  const [loading, setLoading] = useState(false);
  const [pane, setPane] = useState<"favs" | "downloads" | "projects" | "ratings">("favs");
  const [busy, setBusy] = useState<string | null>(null);
  const [legalOpen, setLegalOpen] = useState(false);
  const [shamcashPkg, setShamcashPkg] = useState<ShamcashSelection | null>(null);

  const userId = user?.id;

  const load = useCallback(async () => {
    if (!userId) {
      setMe(null);
      return;
    }
    setLoading(true);
    try {
      const r = await api<MeData>("/api/me");
      setMe(r);
      if (r.user) {
        setUser((prev) =>
          prev
            ? {
                ...prev,
                plan: r.user!.plan,
                credits: r.user!.credits,
                role: r.user!.role,
              }
            : prev,
        );
      }
    } catch {
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, [userId, setUser]);

  useEffect(() => {
    void load();
  }, [load]);

  const openShamcash = (pkg: ShamcashSelection) => {
    if (!userId) {
      toast("تعذر تحديد حساب المستخدم. أعد تسجيل الدخول أولاً.", "err");
      openAuth();
      return;
    }
    setShamcashPkg(pkg);
  };

  if (!user) {
    return (
      <div className="px-4 pt-2">
        <div className="relative overflow-hidden rounded-3xl border border-violet/25 bg-gradient-to-br from-[#1a0d33] via-[#0b0916] to-[#06181f] p-6 text-center">
          <span className="floaty mx-auto mb-3 grid h-16 w-16 place-items-center rounded-2xl border border-neon/35 bg-black/50 text-neon pulse-ring">
            <Icon name="user" className="h-8 w-8" />
          </span>
          <h1 className="font-display text-[22px] font-black leading-tight">حسابك في GAMEVERSE</h1>
          <p className="mx-auto mt-2 max-w-[38ch] text-[12.5px] leading-relaxed text-cream/70">
            سجّل الدخول لتحصل على 60 نقطة مجانية، وتحفظ مفضلتك وسجل تحميلاتك ومشاريعك المولّدة بالذكاء الاصطناعي.
          </p>
          <button type="button" onClick={openAuth} className="btn-neon mt-4 w-full rounded-xl py-3 text-[13.5px]">
            إنشاء حساب / تسجيل الدخول
          </button>
        </div>

        <div className="mt-5 space-y-2">
          {[
            ["heart", "المفضلة", "احفظ الألعاب والتطبيقات للوصول السريع"],
            ["download", "سجل التحميلات", "تابع كل ما حمّلته مع التاريخ والوقت"],
            ["folder", "مشاريع الذكاء الاصطناعي", "استعد أي لعبة أو فيديو أو أغنية أو صورة ولّدتها"],
            ["star", "تقييماتك", "قيّم المحتوى وشاهد أثر تقييمك على الترتيب"],
            ["crown", "الاشتراكات والنقاط", "رقية إلى Premium أو اشترِ رصيدًا إضافيًا"],
          ].map(([icon, title, desc], i) => (
            <Reveal key={title} delay={i * 60}>
              <div className="panel flex items-center gap-3 rounded-2xl p-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-violet/25 bg-violet/10 text-neon">
                  <Icon name={icon} className="h-[18px] w-[18px]" />
                </span>
                <div>
                  <p className="font-display text-[13.5px] font-bold">{title}</p>
                  <p className="text-[11.5px] leading-relaxed text-muted">{desc}</p>
                </div>
                <Icon name="lock" className="mr-auto h-4 w-4 shrink-0 text-muted" />
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    );
  }

  const plan = user.plan === "premium";
  const creditPct = Math.min(100, Math.round((user.credits / (plan ? 500 : 60)) * 100));

  const upgrade = async (target: "premium" | "free") => {
    setBusy("plan");
    try {
      const r = await api<{ user: { plan: string; credits: number }; gateway: string }>("/api/billing", {
        body: { action: "plan", plan: target },
      });
      setUser((prev) => (prev ? { ...prev, plan: r.user.plan, credits: r.user.credits } : prev));
      toast(
        target === "premium"
          ? `تم تفعيل Premium عبر بوابة ${r.gateway === "sandbox" ? "Sandbox التجريبية" : "Stripe"} · +500 نقطة`
          : "تم تحويل الحساب إلى المجاني",
        "ok",
      );
      await load();
      onRefresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ", "err");
    } finally {
      setBusy(null);
    }
  };

  const buy = async (packId: string) => {
    setBusy(packId);
    try {
      const r = await api<{ user: { plan: string; credits: number }; gateway: string }>("/api/billing", {
        body: { action: "credits", pack: packId },
      });
      setUser((prev) => (prev ? { ...prev, credits: r.user.credits } : prev));
      toast(`تمت إضافة الرصيد (${r.gateway === "sandbox" ? "وضع تجريبي" : "دفع حقيقي"})`, "ok");
      await load();
      onRefresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "خطأ", "err");
    } finally {
      setBusy(null);
    }
  };

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST", body: {} });
    setUser(null);
    setMe(null);
    toast("تم تسجيل الخروج", "info");
  };

  const exportData = () => {
    if (!me) return;
    downloadBlob(new Blob([JSON.stringify(me, null, 2)], { type: "application/json" }), `gameverse-${user.username}.json`);
    toast("تم تصدير نسخة من بياناتك بصيغة JSON", "ok");
  };

  return (
    <div className="px-4 pt-1">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0c0a17] p-5">
        <span className="absolute -left-14 -top-16 h-44 w-44 rounded-full opacity-30 blur-3xl" style={{ background: user.avatarColor }} />
        <div className="relative flex items-center gap-3.5">
          <span
            className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-[26px] font-black text-black shadow-lg"
            style={{ background: user.avatarColor }}
          >
            {user.username.charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="font-display text-[19px] font-black leading-tight">{user.username}</h1>
              {plan ? (
                <Badge tone="gold">
                  <Icon name="crown" className="h-3 w-3" filled strokeWidth={0} /> Premium
                </Badge>
              ) : (
                <Badge tone="violet">حساب مجاني</Badge>
              )}
              {user.role === "admin" && <Badge tone="neon">مدير</Badge>}
            </div>
            <p className="mt-0.5 truncate font-mono text-[11px] text-muted" dir="ltr">
              {user.email}
            </p>
            <p className="mt-1 text-[11px] text-muted">
              عضو منذ {new Date(user.createdAt).toLocaleDateString("ar-EG", { month: "long", year: "numeric" })}
            </p>
          </div>
        </div>

        <div className="relative mt-4 rounded-2xl border border-lime/20 bg-lime/[0.05] p-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-bold text-lime">
              <Icon name="coins" className="h-4 w-4" /> رصيد النقاط (Credits)
            </span>
            <span className="font-mono text-[20px] font-black text-lime">{user.credits}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/50">
            <div
              className="h-full rounded-full bg-gradient-to-l from-lime to-neon transition-all duration-700"
              style={{ width: `${creditPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10.5px] text-muted">
            {plan ? "رصيد Premium يُجدَّد شهريًا + تكلفة الأدوات بالنصف" : "الحساب المجاني: 60 نقطة ترحيبية، تكلفة الأدوات كاملة"}
          </p>
        </div>
      </div>

      {me && (
        <div className="mt-5">
          <SectionHead title="الإنجازات" subtitle="تُحسب تلقائيًا من نشاطك الحقيقي في التطبيق" icon="crown" />
          <div className="grid grid-cols-3 gap-2">
            {achievements(me, user.plan).map((a) => (
              <div
                key={a.title}
                className={`relative overflow-hidden rounded-2xl border px-2 py-3 text-center transition ${
                  a.done ? "border-lime/35 bg-lime/[0.07]" : "border-white/8 bg-white/[0.02] opacity-55"
                }`}
              >
                <span className={`mx-auto grid h-8 w-8 place-items-center rounded-xl ${a.done ? "bg-lime/18 text-lime" : "bg-white/6 text-muted"}`}>
                  <Icon name={a.icon} className="h-4 w-4" />
                </span>
                <p className="mt-1.5 text-[10.5px] font-bold leading-tight">{a.title}</p>
                <p className="mt-0.5 font-mono text-[9px] text-muted">{a.done ? "مفتوح" : `${a.now}/${a.need}`}</p>
                {a.done && <span className="absolute -left-6 -top-6 h-12 w-12 rounded-full bg-lime/25 blur-xl" />}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6">
        <SectionHead title="الاشتراكات والرصيد" subtitle="ترقية الحساب وشراء نقاط إضافية" icon="crown" />
        <div className="relative overflow-hidden rounded-2xl border border-gold/30 bg-gradient-to-br from-[#2a1c07] via-[#120e1c] to-[#0b0916] p-4">
          <Badge tone="gold">GAMEVERSE PREMIUM</Badge>
          <h3 className="mt-2 font-display text-[18px] font-black">7$ شهريًا · ألغِ في أي وقت</h3>
          <ul className="mt-2.5 space-y-1.5">
            {[
              "500 نقطة شهريًا تُجدَّد تلقائيًا",
              "نصف تكلفة النقاط لكل أدوات AI",
              "أولوية في طابور التوليد وجودة أعلى",
              "تصدير بدون علامة مائية",
              "شارة Premium ودعم أولوية",
            ].map((p) => (
              <li key={p} className="flex items-start gap-2 text-[12px] text-cream/80">
                <Icon name="check" className="mt-[3px] h-3.5 w-3.5 shrink-0 text-gold" strokeWidth={3} />
                {p}
              </li>
            ))}
          </ul>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => openShamcash({ key: "plan_premium", label: "Premium شهري", amount: 7 })}
              className="rounded-xl border border-purple-400/50 bg-purple-600/90 px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-purple-500"
            >
              الدفع عبر شام كاش ($7)
            </button>
            {plan ? (
              <button
                type="button"
                onClick={() => upgrade("free")}
                disabled={busy === "plan"}
                className="btn-ghost flex-1 rounded-xl py-2.5 text-[12.5px] font-bold text-magenta"
              >
                {busy === "plan" ? <Spinner className="mx-auto h-4 w-4" /> : "إلغاء الاشتراك"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => upgrade("premium")}
                disabled={busy === "plan"}
                className="btn-neon flex-1 rounded-xl py-2.5 text-[13px]"
              >
                {busy === "plan" ? <Spinner className="mx-auto h-4 w-4" /> : "الترقية إلى Premium (تجريبي)"}
              </button>
            )}
          </div>

          <p className="mt-2 font-mono text-[10px] text-purple-200/80" dir="ltr">
            ShamCash Account: {SHAMCASH_RECEIVE_ACCOUNT}
          </p>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {PACKS.map((p) => (
            <div key={p.id} className="panel card-lift flex flex-col justify-between rounded-2xl px-2 py-3 text-center">
              <button type="button" onClick={() => buy(p.id)} disabled={busy === p.id} className="w-full disabled:opacity-60">
                {busy === p.id ? (
                  <Spinner className="mx-auto h-4 w-4" />
                ) : (
                  <>
                    <p className="font-mono text-[17px] font-black text-neon">{p.credits}</p>
                    <p className="mt-0.5 text-[10px] leading-tight text-muted">{p.label}</p>
                    <p className="mt-1.5 rounded-lg bg-lime/15 py-1 font-mono text-[11px] font-bold text-lime">{p.price}$</p>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => openShamcash(getShamcashPackMeta(p.id, p.label, p.price))}
                className="mt-2 w-full rounded-lg border border-purple-500/40 bg-purple-950/50 py-1 text-[10px] font-bold text-purple-200 hover:border-purple-400"
              >
                شام كاش
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6">
        <div className="flex gap-1 rounded-xl border border-white/10 bg-[#0b0916] p-1">
          {[
            { id: "favs", label: "المفضلة", icon: "heart", n: me?.favorites.length },
            { id: "downloads", label: "التحميلات", icon: "download", n: me?.downloads.length },
            { id: "projects", label: "مشاريعي", icon: "folder", n: me?.projects.length },
            { id: "ratings", label: "تقييماتي", icon: "star", n: me?.ratings.length },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setPane(t.id as typeof pane)}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-lg py-2 text-[10.5px] font-bold transition ${
                pane === t.id ? "bg-gradient-to-l from-violet to-neon text-black" : "text-muted"
              }`}
            >
              <Icon name={t.icon} className="h-4 w-4" />
              {t.label}
              {t.n !== undefined && <span className="font-mono text-[9px] opacity-80">{t.n ?? 0}</span>}
            </button>
          ))}
        </div>

        <div className="mt-3">
          {loading ? (
            <p className="flex items-center justify-center gap-2 py-10 text-[12px] text-muted">
              <Spinner className="h-4 w-4" /> جارٍ تحميل بياناتك…
            </p>
          ) : pane === "favs" ? (
            me?.favorites.length ? (
              <div className="space-y-2">
                {me.favorites.map((f) => (
                  <GameRow key={f.game.id} game={f.game} onOpen={openGame} />
                ))}
              </div>
            ) : (
              <Empty icon="heart" title="لا عناصر في المفضلة" hint="افتح أي لعبة أو تطبيق واضغط أيقونة القلب لإضافتها هنا." />
            )
          ) : pane === "downloads" ? (
            me?.downloads.length ? (
              <div className="space-y-2">
                {me.downloads.map((d, i) => (
                  <div key={`${d.game.id}-${i}`} className="panel rounded-2xl p-2.5">
                    <GameRow
                      game={d.game}
                      onOpen={openGame}
                      right={
                        <span className="shrink-0 text-left font-mono text-[9.5px] text-muted">
                          {new Date(d.at).toLocaleDateString("ar-EG")}
                          <br />
                          {new Date(d.at).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      }
                    />
                  </div>
                ))}
              </div>
            ) : (
              <Empty icon="download" title="سجل التحميلات فارغ" hint="كل مرة تضغط فيها «تحميل» يُسجَّل العنصر هنا مع الوقت والتاريخ." />
            )
          ) : pane === "projects" ? (
            me?.projects.length ? (
              <div className="space-y-2">
                {me.projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => openTool(p.kind)}
                    className="panel card-lift flex w-full items-center gap-3 rounded-2xl p-3 text-right"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-black/50 text-neon">
                      <Icon
                        name={p.kind === "game" ? "gamepad" : p.kind === "video" ? "video" : p.kind === "music" ? "music" : "image"}
                        className="h-[18px] w-[18px]"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-1 block text-[13px] font-bold">{p.title}</span>
                      <span className="line-clamp-1 block text-[11px] text-muted">{p.prompt}</span>
                      <span className="mt-0.5 block font-mono text-[9.5px] text-muted">
                        {p.kind.toUpperCase()} · {p.engine} · {new Date(p.createdAt).toLocaleDateString("ar-EG")}
                      </span>
                    </span>
                    <Icon name="chevron" className="h-4 w-4 shrink-0 text-muted" />
                  </button>
                ))}
              </div>
            ) : (
              <Empty icon="folder" title="لا مشاريع محفوظة بعد" hint="افتح AI Studio وجرّب أي أداة — كل نتيجة تُحفظ تلقائيًا في حسابك." />
            )
          ) : me?.ratings.length ? (
            <div className="space-y-2">
              {me.ratings.map((r) => (
                <div key={r.game.id} className="panel rounded-2xl p-3">
                  <div className="flex items-center gap-2">
                    <img src={r.game.coverUrl} alt="" className="h-9 w-9 rounded-lg object-cover" loading="lazy" />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-1 block text-[12.5px] font-bold">{r.game.title}</span>
                      <Stars value={r.value} size={11} />
                    </span>
                    <button
                      type="button"
                      onClick={() => openGame(r.game)}
                      className="shrink-0 rounded-lg border border-neon/35 bg-neon/10 px-2.5 py-1.5 text-[11px] font-bold text-neon"
                    >
                      فتح
                    </button>
                  </div>
                  {r.comment && (
                    <p className="mt-2 rounded-lg bg-black/35 px-2.5 py-2 text-[11.5px] leading-relaxed text-cream/70">{r.comment}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <Empty icon="star" title="لم تقيّم أي عنصر بعد" hint="تقييمك يساعد بقية اللاعبين ويحدّث ترتيب المتجر مباشرة." />
          )}
        </div>
      </div>

      {me && me.creditLogs.length > 0 && (
        <div className="mt-6">
          <SectionHead title="حركة النقاط" subtitle="آخر العمليات على رصيدك" icon="coins" />
          <div className="panel divide-y divide-white/6 rounded-2xl">
            {me.creditLogs.slice(0, 8).map((l) => (
              <div key={l.id} className="flex items-center gap-3 px-3.5 py-2.5">
                <span className={`font-mono text-[14px] font-black ${l.delta > 0 ? "text-lime" : "text-magenta"}`}>
                  {l.delta > 0 ? "+" : ""}
                  {l.delta}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 block text-[12px]">{l.reason}</span>
                  <span className="block font-mono text-[9.5px] text-muted">{new Date(l.at).toLocaleString("ar-EG")}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {me && me.orders.length > 0 && (
        <div className="mt-6">
          <SectionHead title="سجل الطلبات" subtitle="الاشتراكات وباقات النقاط" icon="folder" />
          <div className="space-y-2">
            {me.orders.map((o) => (
              <div key={o.id} className="panel flex items-center gap-3 rounded-xl px-3.5 py-2.5">
                <Icon name={o.kind === "plan" ? "crown" : "coins"} className={`h-4 w-4 ${o.kind === "plan" ? "text-gold" : "text-neon"}`} />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 block text-[12px] font-bold">{o.label}</span>
                  <span className="block font-mono text-[9.5px] text-muted">
                    #{o.id} · {new Date(o.at).toLocaleDateString("ar-EG")} · {o.status}
                  </span>
                </span>
                <span className="font-mono text-[12px] font-bold text-lime">{(o.amount / 100).toFixed(2)}$</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6">
        <SectionHead title="الإعدادات والأمان" subtitle="إدارة الجلسة وبياناتك" icon="settings" />
        <div className="panel divide-y divide-white/6 overflow-hidden rounded-2xl">
          {user.role === "admin" && (
            <a href="/admin" className="flex items-center gap-3 px-3.5 py-3 transition hover:bg-white/4">
              <Icon name="shield" className="h-4 w-4 text-neon" />
              <span className="flex-1 text-[12.5px] font-bold">لوحة تحكم المدير</span>
              <Icon name="chevron" className="h-4 w-4 text-muted" />
            </a>
          )}
          <button type="button" onClick={() => setTab("studio")} className="flex w-full items-center gap-3 px-3.5 py-3 text-right transition hover:bg-white/4">
            <Icon name="sparkles" className="h-4 w-4 text-violet2" />
            <span className="flex-1 text-[12.5px] font-bold">فتح استوديو الذكاء الاصطناعي</span>
            <Icon name="chevron" className="h-4 w-4 text-muted" />
          </button>
          <button type="button" onClick={exportData} className="flex w-full items-center gap-3 px-3.5 py-3 text-right transition hover:bg-white/4">
            <Icon name="download" className="h-4 w-4 text-lime" />
            <span className="flex-1 text-[12.5px] font-bold">تصدير نسخة من بياناتي (JSON)</span>
            <Icon name="chevron" className="h-4 w-4 text-muted" />
          </button>
          <button
            type="button"
            onClick={() => requireAuth() && setLegalOpen(true)}
            className="flex w-full items-center gap-3 px-3.5 py-3 text-right transition hover:bg-white/4"
          >
            <Icon name="lock" className="h-4 w-4 text-gold" />
            <span className="flex-1 text-[12.5px] font-bold">الخصوصية وشروط الاستخدام</span>
            <Icon name="chevron" className="h-4 w-4 text-muted" />
          </button>
          <button type="button" onClick={logout} className="flex w-full items-center gap-3 px-3.5 py-3 text-right transition hover:bg-magenta/10">
            <Icon name="logout" className="h-4 w-4 text-magenta" />
            <span className="flex-1 text-[12.5px] font-bold text-magenta">تسجيل الخروج</span>
          </button>
        </div>

        <p className="mt-4 text-center font-mono text-[9.5px] tracking-[0.18em] text-muted">
          GAMEVERSE AI · v1.0.0 · ANDROID BUILD
        </p>
      </div>

      {shamcashPkg && userId && (
        <ModalBoundary onReset={() => setShamcashPkg(null)}>
          <ShamcashModal
            userId={Number(userId)}
            packageKey={shamcashPkg.key}
            label={shamcashPkg.label}
            amount={shamcashPkg.amount}
            receiveAccount={SHAMCASH_RECEIVE_ACCOUNT}
            onClose={() => {
              setShamcashPkg(null);
              void load();
            }}
          />
        </ModalBoundary>
      )}

      <Sheet open={legalOpen} onClose={() => setLegalOpen(false)} title="الخصوصية وشروط الاستخدام">
        <div className="space-y-3 text-[12.5px] leading-relaxed text-cream/75">
          <p>
            <strong className="text-cream">البيانات التي نجمعها:</strong> البريد الإلكتروني واسم المستخدم وكلمة مرور مُجزّأة (scrypt + ملح عشوائي) وسجل
            التحميلات والتقييمات والمشاريع التي تولّدها. لا نطلب بيانات دفع؛ عمليات الشراء تُسجَّل كطلبات في قاعدة البيانات فقط.
          </p>
          <p>
            <strong className="text-cream">أمان الجلسات:</strong> تُخزَّن الجلسة في كوكيز <span className="font-mono">httpOnly</span> مع صلاحية 30
            يومًا، وتُحذف فور تسجيل الخروج.
          </p>
          <p>
            <strong className="text-cream">روابط التحميل:</strong> كل الألعاب والتطبيقات تُحمَّل من متاجر رسمية (Steam / Google Play) أو من ملفات
            APK موقّعة عند توفر ترخيص التوزيع. لا نوزّع محتوى محميًّا بدون إذن.
          </p>
          <p>
            <strong className="text-cream">محتوى الذكاء الاصطناعي:</strong> المشاريع التي تولّدها ملكك، ويمكنك تصديرها في أي وقت. يُمنع استخدام
            الأدوات لإنتاج محتوى مسيء أو مضلِّل، ويُمكن للمدير إيقاف أي حساب يخالف ذلك.
          </p>
          <p>
            <strong className="text-cream">النقاط والاشتراكات:</strong> رصيد النقاط يُستهلك عند كل عملية توليد حسب تكلفة الأداة، ويمكن شراؤه أو
            الحصول عليه عبر اشتراك Premium. الطلبات قابلة للاسترداد خلال 7 أيام عبر الدعم.
          </p>
        </div>
      </Sheet>
    </div>
  );
}
