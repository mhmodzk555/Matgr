"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppContext, type AiMeta, type Tab } from "@/lib/appctx";
import { api } from "@/lib/api";
import type { Bootstrap, Game, ProjectKind, User } from "@/lib/types";
import { Icon, Sheet, ToastHost, useToast } from "@/components/ui";
import Home from "@/components/views/Home";
import Store from "@/components/views/Store";
import Studio from "@/components/views/Studio";
import Profile from "@/components/views/Profile";
import GameDetail from "@/components/views/GameDetail";
import AuthSheet from "@/components/AuthSheet";
import GameTool from "@/components/tools/GameTool";
import VideoTool from "@/components/tools/VideoTool";
import MusicTool from "@/components/tools/MusicTool";
import ImageTool from "@/components/tools/ImageTool";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "home", label: "الرئيسية", icon: "home" },
  { id: "games", label: "الألعاب", icon: "gamepad" },
  { id: "apps", label: "التطبيقات", icon: "grid" },
  { id: "studio", label: "AI Studio", icon: "sparkles" },
  { id: "me", label: "حسابي", icon: "user" },
];

function StatusBar() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="relative z-40 flex items-center justify-between px-5 pt-2 pb-1 text-[11px] font-semibold text-cream/70">
      <span className="font-mono tracking-wider" dir="ltr">
        {now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
      </span>
      <span className="flex items-center gap-1.5" dir="ltr">
        <svg width="15" height="11" viewBox="0 0 15 11" fill="currentColor" aria-hidden="true">
          <rect x="0" y="7" width="2.6" height="4" rx="1" />
          <rect x="3.6" y="5" width="2.6" height="6" rx="1" />
          <rect x="7.2" y="2.6" width="2.6" height="8.4" rx="1" />
          <rect x="10.8" y="0" width="2.6" height="11" rx="1" opacity=".35" />
        </svg>
        <span className="text-[9.5px] font-bold">5G</span>
        <svg width="22" height="11" viewBox="0 0 22 11" aria-hidden="true">
          <rect x="0.5" y="0.5" width="18" height="10" rx="2.6" fill="none" stroke="currentColor" strokeOpacity=".55" />
          <rect x="2" y="2" width="12" height="7" rx="1.6" fill="currentColor" />
          <rect x="19.6" y="3.6" width="2" height="3.8" rx="1" fill="currentColor" fillOpacity=".55" />
        </svg>
      </span>
    </div>
  );
}

function BottomNav({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const index = TABS.findIndex((t) => t.id === tab);
  return (
    <nav className="relative z-40 border-t border-white/8 bg-[#0a0814]/95 px-2 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl">
      <div className="relative flex items-stretch justify-between">
        <span
          className="pointer-events-none absolute -top-2 h-[3px] w-12 rounded-full bg-gradient-to-r from-violet to-neon shadow-[0_0_14px_2px_rgba(34,211,238,.75)] transition-all duration-[420ms] [transition-timing-function:cubic-bezier(.2,.9,.2,1)]"
          style={{ right: `calc(${(index / TABS.length) * 100}% + ${(100 / TABS.length / 2) * 1}% - 24px)` }}
        />
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="group relative flex flex-1 flex-col items-center gap-1 py-1.5"
              aria-current={active}
            >
              <span
                className={`grid h-9 w-9 place-items-center rounded-xl transition-all duration-300 ${
                  active
                    ? "scale-110 bg-gradient-to-br from-violet/35 to-neon/25 text-neon shadow-[0_0_20px_-4px_rgba(34,211,238,.9)]"
                    : "text-muted group-hover:text-cream/80"
                }`}
              >
                <Icon name={t.icon} className="h-[19px] w-[19px]" filled={active && t.id === "home"} strokeWidth={active ? 2 : 1.7} />
              </span>
              <span className={`text-[10px] font-bold transition-colors ${active ? "text-cream" : "text-muted"}`}>{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function ShellInner({ initialUser, initialData }: { initialUser: User | null; initialData: Bootstrap }) {
  const { push } = useToast();
  const [user, setUser] = useState<User | null>(initialUser);
  const [data, setData] = useState<Bootstrap>(initialData);
  const [tab, setTabState] = useState<Tab>("home");
  const [gameView, setGameView] = useState<Game | null>(null);
  const [toolView, setToolView] = useState<ProjectKind | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [newsOpen, setNewsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState<string[]>(["pc", "mobile"]);
  const [ai, setAi] = useState<AiMeta>({
    costs: { game: 15, video: 12, music: 8, image: 4 },
    tools: { game: true, video: true, music: true, image: true },
  });
  const [progress, setProgress] = useState(0);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const pullStart = useRef<number | null>(null);
  const screenRef = useRef<HTMLDivElement>(null);

  const refreshAi = useCallback(async () => {
    try {
      const r = await api<{ costs: Record<string, number>; tools: Record<string, boolean>; maintenance: boolean }>("/api/ai");
      setAi({ costs: r.costs, tools: r.tools, maintenance: r.maintenance });
    } catch {
      /* نبقي القيم الافتراضية */
    }
  }, []);

  // مؤشر تقدّم التمرير داخل شاشة التطبيق
  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = el.scrollHeight - el.clientHeight;
        setProgress(max > 8 ? Math.min(1, el.scrollTop / max) : 0);
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const setTab = useCallback((t: Tab) => {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(8);
    setTabState(t);
    setGameView(null);
    setToolView(null);
    screenRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const r = await api<{ user: User | null }>("/api/auth/me");
      setUser(r.user);
    } catch {
      /* تجاهل */
    }
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const r = await api<{ data: Bootstrap }>("/api/bootstrap");
      setData(r.data);
    } catch {
      /* تجاهل */
    }
  }, []);

  useEffect(() => {
    refreshUser();
    refreshAi();
    // روابط اختصارات PWA العميقة: /?tab=studio
    const param = new URLSearchParams(window.location.search).get("tab");
    if (param && TABS.some((t) => t.id === param)) setTabState(param as Tab);
    // تسجيل Service Worker ليعمل التطبيق كتطبيق أندرويد قابل للتثبيت
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, [refreshUser, refreshAi]);

  const onPullRelease = useCallback(async () => {
    if (pull > 72 && !refreshing) {
      setRefreshing(true);
      if ("vibrate" in navigator) navigator.vibrate?.(18);
      await Promise.all([refreshData(), refreshUser(), refreshAi()]);
      setRefreshing(false);
      push("تم تحديث المحتوى", "ok");
    }
    setPull(0);
    pullStart.current = null;
  }, [pull, refreshing, refreshData, refreshUser, refreshAi, push]);

  const requireAuth = useCallback(
    (why?: string) => {
      if (user) return true;
      setAuthOpen(true);
      if (why) push(why, "info");
      return false;
    },
    [user, push],
  );

  const ctx = useMemo(
    () => ({
      ai,
      refreshAi,
      user,
      setUser,
      refreshUser,
      toast: push,
      tab,
      setTab,
      openGame: (g: Game) => {
        setGameView(g);
        screenRef.current?.scrollTo({ top: 0 });
      },
      openTool: (k: ProjectKind) => {
        setToolView(k);
        screenRef.current?.scrollTo({ top: 0 });
      },
      openAuth: () => setAuthOpen(true),
      requireAuth,
      platformFilter,
      setPlatformFilter,
      query,
      setQuery,
    }),
    [ai, refreshAi, user, refreshUser, push, tab, setTab, requireAuth, platformFilter, query],
  );

  const titles: Record<Tab, string> = {
    home: "الرئيسية",
    games: "متجر الألعاب",
    apps: "التطبيقات والمتنوع",
    studio: "استوديو الذكاء الاصطناعي",
    me: "حسابي",
  };

  return (
    <AppContext.Provider value={ctx}>
      <div className="stage">
        <div className="device noise">
          <StatusBar />
          <header className="relative z-30 flex items-center justify-between gap-3 px-4 pb-2.5 pt-1">
            <button onClick={() => setTab("home")} className="flex items-center gap-2.5 text-right">
              <span className="relative grid h-9 w-9 place-items-center">
                <span className="absolute inset-0 rounded-xl bg-gradient-to-br from-violet via-fuchsia-500 to-neon opacity-90" />
                <span className="absolute inset-[1.5px] rounded-[10px] bg-[#0a0814]" />
                <Icon name="bolt" className="relative h-[18px] w-[18px] text-neon" filled strokeWidth={0} />
              </span>
              <span className="leading-none">
                <span className="block font-display text-[16px] font-black tracking-tight">
                  GAME<span className="text-neon">VERSE</span>
                </span>
                <span className="mt-[3px] block font-mono text-[9px] tracking-[0.22em] text-muted">AI · {titles[tab]}</span>
              </span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setNewsOpen(true)}
                className="relative grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-muted transition hover:border-neon/50 hover:text-neon"
                aria-label="الإشعارات والعروض"
              >
                <Icon name="bell" className="h-[17px] w-[17px]" />
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-magenta blink" />
              </button>
              {user ? (
                <button
                  onClick={() => setTab("me")}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2 py-1.5 transition hover:border-violet/50"
                >
                  <span className="font-mono text-[12px] font-bold text-lime">{user.credits}</span>
                  <Icon name="coins" className="h-4 w-4 text-lime/80" />
                  <span
                    className="grid h-6 w-6 place-items-center rounded-lg text-[11px] font-black text-black"
                    style={{ background: user.avatarColor }}
                  >
                    {user.username.charAt(0)}
                  </span>
                </button>
              ) : (
                <button onClick={() => setAuthOpen(true)} className="btn-neon rounded-xl px-3.5 py-2 text-[12px]">
                  دخول
                </button>
              )}
            </div>
          </header>

          <div className="relative h-[2px] w-full bg-white/6">
            <span
              className="block h-full bg-gradient-to-l from-neon via-violet2 to-magenta shadow-[0_0_10px_rgba(34,211,238,.8)] transition-[width] duration-150"
              style={{ width: `${progress * 100}%` }}
            />
          </div>

          <div
            ref={screenRef}
            className="screen"
            onTouchStart={(e) => {
              if (screenRef.current && screenRef.current.scrollTop <= 0) pullStart.current = e.touches[0].clientY;
            }}
            onTouchMove={(e) => {
              if (pullStart.current === null || !screenRef.current || screenRef.current.scrollTop > 0) return;
              const dy = e.touches[0].clientY - pullStart.current;
              if (dy > 0) setPull(Math.min(120, dy * 0.5));
            }}
            onTouchEnd={onPullRelease}
            onTouchCancel={onPullRelease}
          >
            <div
              className="flex items-center justify-center overflow-hidden transition-[height] duration-200"
              style={{ height: pull > 4 || refreshing ? 46 : 0 }}
              aria-hidden={pull <= 4 && !refreshing}
            >
              <span className={`flex items-center gap-2 text-[11.5px] font-bold text-neon ${refreshing ? "" : "transition-opacity"}`} style={{ opacity: refreshing ? 1 : Math.min(1, pull / 72) }}>
                <span className={refreshing ? "inline-block animate-spin" : ""} style={{ transform: `rotate(${pull * 3}deg)` }}>
                  <Icon name="layers" className="h-4 w-4" />
                </span>
                {refreshing ? "جارٍ التحديث…" : pull > 72 ? "أفلت للتحديث" : "اسحب للأسفل للتحديث"}
              </span>
            </div>
            <div key={tab} className="screen-in pb-4" style={{ transform: pull > 0 ? `translateY(${pull * 0.35}px)` : undefined }}>
              {tab === "home" && <Home data={data} onRefresh={refreshData} />}
              {tab === "games" && <Store data={data} mode="games" />}
              {tab === "apps" && <Store data={data} mode="apps" />}
              {tab === "studio" && <Studio data={data} />}
              {tab === "me" && <Profile data={data} onRefresh={refreshData} />}
            </div>

          </div>

          {gameView && <GameDetail game={gameView} onClose={() => setGameView(null)} onChanged={refreshData} />}
          {toolView === "game" && <GameTool onClose={() => setToolView(null)} />}
          {toolView === "video" && <VideoTool onClose={() => setToolView(null)} />}
          {toolView === "music" && <MusicTool onClose={() => setToolView(null)} />}
          {toolView === "image" && <ImageTool onClose={() => setToolView(null)} />}

          <BottomNav tab={tab} setTab={setTab} />

          <AuthSheet
            open={authOpen}
            onClose={() => setAuthOpen(false)}
            onAuthed={(u) => {
              setUser(u);
              refreshData();
            }}
          />

          <Sheet open={newsOpen} onClose={() => setNewsOpen(false)} title="العروض والتحديثات">
            <div className="space-y-2.5">
              {data.announcements.map((a) => (
                <div key={a.id} className="panel rounded-2xl p-3.5">
                  <div className="mb-1 flex items-center gap-2">
                    <span
                      className={`rounded-md px-1.5 py-[2px] text-[10px] font-black ${
                        a.type === "offer" ? "bg-lime/20 text-lime" : a.type === "update" ? "bg-neon/20 text-neon" : "bg-violet/25 text-violet2"
                      }`}
                    >
                      {a.type === "offer" ? "عرض" : a.type === "update" ? "تحديث" : "خبر"}
                    </span>
                    <h4 className="font-display text-[14px] font-bold">{a.title}</h4>
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-muted">{a.body}</p>
                </div>
              ))}
            </div>
          </Sheet>
        </div>
      </div>
    </AppContext.Provider>
  );
}

export default function AppShell(props: { initialUser: User | null; initialData: Bootstrap }) {
  return (
    <ToastHost>
      <ShellInner {...props} />
    </ToastHost>
  );
}
