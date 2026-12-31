"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

/* ---------------------------------- icons ---------------------------------- */

const PATHS: Record<string, ReactNode> = {
  home: <path d="M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />,
  gamepad: (
    <>
      <path d="M7 8h10a4 4 0 0 1 4 4v2a3 3 0 0 1-5.4 1.8L14.4 14H9.6l-1.2 1.8A3 3 0 0 1 3 14v-2a4 4 0 0 1 4-4z" />
      <path d="M7.5 11v2.5M6.25 12.25h2.5M15.5 11.5h.01M17.5 13h.01" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="2" />
      <rect x="13" y="4" width="7" height="7" rx="2" />
      <rect x="4" y="13" width="7" height="7" rx="2" />
      <rect x="13" y="13" width="7" height="7" rx="2" />
    </>
  ),
  sparkles: (
    <>
      <path d="M12 3.5 13.7 8l4.5 1.7-4.5 1.7L12 16l-1.7-4.6L5.8 9.7 10.3 8z" />
      <path d="M18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7zM5.5 14l.5 1.3 1.3.5-1.3.5L5.5 18l-.5-1.7-1.3-.5 1.3-.5z" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20.2c1.3-3.6 4-5.4 7.5-5.4s6.2 1.8 7.5 5.4" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.5 4.5" />
    </>
  ),
  download: <path d="M12 3.5v11m0 0 4-4m-4 4-4-4M4.5 17.5v1a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1" />,
  star: <path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.5 9.8l5.9-.8z" />,
  heart: <path d="M12 20s-7.4-4.5-7.4-9.4A4.1 4.1 0 0 1 12 8.2a4.1 4.1 0 0 1 7.4 2.4C19.4 15.5 12 20 12 20z" />,
  play: <path d="M8 5.5v13l11-6.5z" />,
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="m4.5 17.5 4.8-4.4 3.4 3 2.9-2.4 4 3.6" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V6.5l10-2v11" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="15.5" r="2.5" />
    </>
  ),
  video: (
    <>
      <rect x="3" y="6" width="12.5" height="12" rx="2.5" />
      <path d="m15.5 12.5 5.5-3.5v8l-5.5-3.5z" />
    </>
  ),
  code: <path d="m9 8-4.5 4L9 16M15 8l4.5 4L15 16M13.5 5.5l-3 13" />,
  shield: <path d="M12 3.2 19 6v6c0 4.2-2.9 7.4-7 8.8-4.1-1.4-7-4.6-7-8.8V6z" />,
  crown: <path d="M4 17.5 3 7.5l5 3.5 4-6 4 6 5-3.5-1 10z" />,
  coins: (
    <>
      <ellipse cx="12" cy="7" rx="7" ry="3" />
      <path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 14.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1v.3a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-2.8-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3.3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.1-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 2.8 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.3a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4 1z" />
    </>
  ),
  chevron: <path d="m14.5 6-6 6 6 6" />,
  chevronDown: <path d="m6 9.5 6 6 6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l1 13h9l1-13M10.5 11v5.5M13.5 11v5.5" />,
  edit: <path d="M4.5 19.5h4L20 8a2.1 2.1 0 0 0-3-3L5.5 16.5zM14.5 6.5l3 3" />,
  upload: <path d="M12 20V8.5m0 0 4 4m-4-4-4 4M4.5 5.5h15" />,
  logout: <path d="M15 4.5h3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3M11 8l-4 4 4 4M7 12h11" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  bell: <path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 4 1.5 5.5 1.5 5.5H5S6.5 14 6.5 10zM10 19a2 2 0 0 0 4 0" />,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  share: (
    <>
      <circle cx="17.5" cy="6" r="2.5" />
      <circle cx="6.5" cy="12" r="2.5" />
      <circle cx="17.5" cy="18" r="2.5" />
      <path d="m8.8 10.8 6.4-3.5M8.8 13.2l6.4 3.5" />
    </>
  ),
  android: <path d="M6 11h12v6a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zm0 0a6 6 0 0 1 12 0M9 7.5 8 5.8M15 7.5l1-1.7M9.8 9h.01M14.2 9h.01M4.5 12.5v4M19.5 12.5v4" />,
  desktop: (
    <>
      <rect x="3" y="4.5" width="18" height="12" rx="2" />
      <path d="M8.5 20.5h7M12 16.5v4" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.4 2.4 3.6 5.3 3.6 8.5s-1.2 6.1-3.6 8.5c-2.4-2.4-3.6-5.3-3.6-8.5S9.6 5.9 12 3.5z" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3.5 2" />
    </>
  ),
  trending: <path d="M3.5 16.5 9 11l3.5 3.5L20 7m0 0h-4.5M20 7v4.5" />,
  bolt: <path d="M13.5 3 5 13.5h5.5L10 21l8.5-10.5H13z" />,
  layers: <path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8zM3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5" />,
  folder: <path d="M3.5 7.5a2 2 0 0 1 2-2h3.2l2 2.5h7.8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />,
  users: (
    <>
      <circle cx="9.5" cy="8.5" r="3.2" />
      <path d="M3.5 19.5c1-3 3.2-4.6 6-4.6s5 1.6 6 4.6M16.5 6.2a3 3 0 0 1 0 5.8M18 15.3c1.6.7 2.7 2 3.3 3.7" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="10.5" rx="2.5" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
      <path d="m4 7.5 8 5.5 8-5.5" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  wand: <path d="m5 19 9.5-9.5M15 4.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9zM19.5 12l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6zM9 3l.6 1.4L11 5l-1.4.6L9 7l-.6-1.4L7 5l1.4-.6z" />,
  expand: <path d="M9 4.5H4.5V9M15 4.5h4.5V9M9 19.5H4.5V15M15 19.5h4.5V15" />,
};

export function Icon({
  name,
  className = "w-5 h-5",
  filled = false,
  strokeWidth = 1.7,
  style,
}: {
  name: keyof typeof PATHS | string;
  className?: string;
  filled?: boolean;
  strokeWidth?: number;
  style?: CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      style={style}
      className={className}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name] ?? PATHS.sparkles}
    </svg>
  );
}

/* --------------------------------- reveal ---------------------------------- */

export function Reveal({
  children,
  delay = 0,
  className = "",
  as: Tag = "div",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article";
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("in");
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            el.classList.add("in");
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    // @ts-expect-error dynamic tag
    <Tag ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </Tag>
  );
}

/* ---------------------------------- misc ----------------------------------- */

export function Stars({ value, size = 12, onChange }: { value: number; size?: number; onChange?: (v: number) => void }) {
  return (
    <span className="inline-flex items-center gap-[2px]" dir="ltr">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          disabled={!onChange}
          onClick={() => onChange?.(i)}
          style={{ width: size + 4, height: size + 4 }}
          className={`grid place-items-center ${onChange ? "cursor-pointer transition-transform hover:scale-125" : "cursor-default"}`}
          aria-label={`${i} من 5`}
        >
          <Icon
            name="star"
            filled={i <= Math.round(value)}
            strokeWidth={1.4}
            style={{ width: size, height: size }}
            className={i <= Math.round(value) ? "text-gold" : "text-white/25"}
          />
        </button>
      ))}
    </span>
  );
}

export function Chip({
  active,
  children,
  onClick,
  icon,
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  icon?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-active={active ? "true" : "false"}
      className="chip shrink-0 rounded-full px-3.5 py-2 text-[12.5px] font-semibold whitespace-nowrap flex items-center gap-1.5"
    >
      {icon && <Icon name={icon} className="w-3.5 h-3.5" />}
      {children}
    </button>
  );
}

export function Badge({
  children,
  tone = "violet",
  className = "",
}: {
  children: ReactNode;
  tone?: "violet" | "neon" | "lime" | "magenta" | "gold" | "dark";
  className?: string;
}) {
  const tones: Record<string, string> = {
    violet: "bg-violet/22 text-violet2 border-violet/40",
    neon: "bg-neon/18 text-neon border-neon/40",
    lime: "bg-lime/20 text-lime border-lime/40",
    magenta: "bg-magenta/20 text-magenta border-magenta/40",
    gold: "bg-gold/20 text-gold border-gold/40",
    dark: "bg-black/55 text-cream/85 border-white/12",
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-[3px] text-[10.5px] font-bold ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-50 flex items-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/72 backdrop-blur-[3px] fade-in" onClick={onClose} />
      <div className="relative w-full max-h-[88%] overflow-y-auto rounded-t-[26px] border-t border-white/12 bg-ink2 sheet-up">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/8 bg-ink2/95 px-4 py-3 backdrop-blur">
          <h3 className="font-display text-[17px] font-extrabold">{title}</h3>
          <button onClick={onClose} className="rounded-full border border-white/12 p-1.5 text-muted hover:text-neon" aria-label="إغلاق">
            <Icon name="x" className="w-4 h-4" />
          </button>
        </div>
        <div className="px-4 py-4">{children}</div>
        {footer && <div className="sticky bottom-0 border-t border-white/8 bg-ink2/95 px-4 py-3 backdrop-blur">{footer}</div>}
      </div>
    </div>
  );
}

/* --------------------------------- toasts ---------------------------------- */

type Toast = { id: number; msg: string; tone: "ok" | "err" | "info" };
const ToastCtx = createContext<{ push: (msg: string, tone?: Toast["tone"]) => void }>({ push: () => {} });
export const useToast = () => useContext(ToastCtx);

export function ToastHost({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((msg: string, tone: Toast["tone"] = "info") => {
    const id = Date.now() + Math.random();
    setItems((p) => [...p, { id, msg, tone }]);
    setTimeout(() => setItems((p) => p.filter((t) => t.id !== id)), 3600);
  }, []);
  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="pointer-events-none absolute inset-x-0 top-2 z-[60] flex flex-col items-center gap-2 px-3">
        {items.map((t) => (
          <div
            key={t.id}
            className={`pop-in pointer-events-auto w-full max-w-[92%] rounded-xl border px-3.5 py-2.5 text-[13px] font-semibold shadow-2xl backdrop-blur ${
              t.tone === "ok"
                ? "border-neon/45 bg-neon/12 text-neon"
                : t.tone === "err"
                  ? "border-magenta/45 bg-magenta/12 text-[#ff8ab5]"
                  : "border-violet/40 bg-violet/12 text-cream"
            }`}
          >
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* -------------------------------- counters --------------------------------- */

export function CountUp({ to, duration = 900, className = "" }: { to: number; duration?: number; className?: string }) {
  const [v, setV] = useState(0);
  const ref = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setV(to);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to, duration]);
  return (
    <span ref={ref} className={className}>
      {v.toLocaleString("ar-EG")}
    </span>
  );
}

export function Spinner({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`animate-spin ${className}`} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function SectionHead({
  title,
  subtitle,
  action,
  icon,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  icon?: string;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="flex items-center gap-2.5">
        {icon && (
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-violet/30 bg-violet/12 text-neon">
            <Icon name={icon} className="w-4 h-4" />
          </span>
        )}
        <div>
          <h2 className="font-display text-[17px] font-extrabold leading-tight tracking-tight">{title}</h2>
          {subtitle && <p className="text-[11.5px] text-muted">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Empty({ icon = "layers", title, hint }: { icon?: string; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/12 bg-white/[0.02] px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full border border-violet/30 bg-violet/10 text-neon">
        <Icon name={icon} className="w-5 h-5" />
      </span>
      <p className="font-display text-[15px] font-bold">{title}</p>
      {hint && <p className="max-w-[34ch] text-[12px] leading-relaxed text-muted">{hint}</p>}
    </div>
  );
}
