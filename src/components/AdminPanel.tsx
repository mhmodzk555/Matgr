"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { Badge, CountUp, Empty, Icon, Sheet, Spinner } from "@/components/ui";

type AdminGame = {
  id: number;
  slug: string;
  title: string;
  titleEn: string;
  platform: string;
  category: string;
  developer: string;
  coverUrl: string;
  videoUrl: string;
  sizeMb: number;
  version: string;
  downloads: number;
  ratingCount: number;
  ratingSum: number;
  downloadUrl: string;
  apkUrl: string;
  featured: boolean;
  isNew: boolean;
  offer: number;
  description: string;
  requirements: Record<string, string>;
  tags: string[];
  gallery: string[];
  androidVersion: string;
  releaseYear: number;
  onlineMode: string;
  graphics: string;
};
type AdminUser = { id: number; email: string; username: string; role: string; plan: string; credits: number; banned: boolean; createdAt: string };
type AdminProject = { id: number; userId: number; kind: string; title: string; prompt: string; engine: string; createdAt: string };
type AdminOrder = { id: number; userId: number; kind: string; label: string; credits: number; amount: number; status: string; createdAt: string };
type AdminDownload = { id: number; userId: number | null; gameId: number; createdAt: string };
type AdminAnn = { id: number; title: string; body: string; type: string; active: boolean; createdAt: string };
type Provider = { name: string; envKey: string; active: boolean; use: string };
type Stats = { games: number; users: number; projects: number; orders: number; downloads: number; votes: number; revenue: number; premiumUsers: number; pc: number; mobile: number; mix: number; ai: number };
type AppSettings = { aiCosts: Record<string, number>; toolsEnabled: Record<string, boolean>; signupCredits: number; premiumCredits: number; maintenance: boolean };
type Payload = { stats: Stats; settings: AppSettings; games: AdminGame[]; users: AdminUser[]; projects: AdminProject[]; orders: AdminOrder[]; downloads: AdminDownload[]; announcements: AdminAnn[]; providers: Provider[] };

const TABS = [
  { id: "overview", label: "نظرة عامة", icon: "layers" },
  { id: "content", label: "المحتوى", icon: "gamepad" },
  { id: "users", label: "المستخدمون", icon: "users" },
  { id: "traffic", label: "التحميلات والطلبات", icon: "download" },
  { id: "ai", label: "مشاريع AI", icon: "sparkles" },
  { id: "news", label: "الإعلانات", icon: "bell" },
  { id: "settings", label: "المزوّدون والرفع", icon: "settings" },
];

const EMPTY_FORM = {
  id: 0,
  title: "",
  titleEn: "",
  slug: "",
  platform: "mobile",
  category: "أكشن وحرب",
  developer: "GameVerse Studios",
  description: "",
  coverUrl: "",
  videoUrl: "",
  gallery: "",
  sizeMb: 500,
  version: "1.0.0",
  androidVersion: "7.0",
  releaseYear: new Date().getFullYear(),
  downloadUrl: "",
  apkUrl: "",
  tags: "",
  featured: false,
  isNew: true,
  offer: 0,
  onlineMode: "أوفلاين",
  graphics: "3D",
  requirements: "نظام التشغيل=Android 7.0+\nالذاكرة العشوائية=3 GB\nالتخزين=1 GB",
};

export default function AdminPanel({ user }: { user: User }) {
  const [data, setData] = useState<Payload | null>(null);
  const [tab, setTab] = useState("overview");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [editor, setEditor] = useState<typeof EMPTY_FORM | null>(null);
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      setErr("");
      setData(await api<Payload>("/api/admin"));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذّر تحميل البيانات");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const mutate = async (action: string, payload: Record<string, unknown>, okMsg?: string) => {
    setBusy(true);
    try {
      await api("/api/admin", { body: { action, data: payload } });
      setMsg(okMsg ?? "تم الحفظ");
      setTimeout(() => setMsg(""), 2600);
      await load();
      return true;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "فشل التنفيذ");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const saveGame = async () => {
    if (!editor) return;
    if (!editor.title.trim()) {
      setErr("العنوان مطلوب");
      return;
    }
    const requirements: Record<string, string> = {};
    editor.requirements.split("\n").forEach((line) => {
      const [k, ...rest] = line.split("=");
      if (k?.trim() && rest.length) requirements[k.trim()] = rest.join("=").trim();
    });
    const ok = await mutate(
      "game.save",
      {
        id: editor.id || undefined,
        title: editor.title,
        titleEn: editor.titleEn,
        slug: editor.slug,
        platform: editor.platform,
        category: editor.category,
        developer: editor.developer,
        description: editor.description,
        coverUrl: editor.coverUrl,
        videoUrl: editor.videoUrl,
        gallery: editor.gallery.split("\n").map((s) => s.trim()).filter(Boolean),
        sizeMb: Number(editor.sizeMb),
        version: editor.version,
        androidVersion: editor.androidVersion,
        releaseYear: Number(editor.releaseYear),
        downloadUrl: editor.downloadUrl,
        apkUrl: editor.apkUrl,
        tags: editor.tags.split(",").map((s) => s.trim()).filter(Boolean),
        featured: editor.featured,
        isNew: editor.isNew,
        offer: Number(editor.offer),
        onlineMode: editor.onlineMode,
        graphics: editor.graphics,
        requirements,
      },
      editor.id ? "تم تحديث العنصر" : "تمت إضافة العنصر إلى المتجر",
    );
    if (ok) setEditor(null);
  };

  const uploadFile = async (file: File, target: "cover" | "apk" | "generic") => {
    const fd = new FormData();
    fd.append("file", file);
    setBusy(true);
    try {
      const r = await api<{ url: string; size: number }>("/api/admin/upload", { body: fd });
      if (target === "cover" && editor) setEditor({ ...editor, coverUrl: r.url });
      else if (target === "apk" && editor) setEditor({ ...editor, apkUrl: r.url });
      setMsg(`تم رفع الملف (${(r.size / 1024).toFixed(0)}KB) → ${r.url}`);
      setTimeout(() => setMsg(""), 4000);
      return r.url;
    } catch (e) {
      setErr(e instanceof Error ? e.message : "فشل الرفع");
      return "";
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stage">
      <div className="device noise">
        <header className="relative z-30 flex items-center gap-3 border-b border-white/8 bg-[#0a0814] px-4 py-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl border border-neon/40 bg-neon/10 text-neon">
            <Icon name="shield" className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[15px] font-black leading-tight">لوحة تحكم المدير</h1>
            <p className="font-mono text-[9px] tracking-[0.16em] text-muted">GAMEVERSE ADMIN · {user.email}</p>
          </div>
          <Link href="/" className="btn-ghost rounded-xl px-3 py-2 text-[11.5px] font-bold">
            <Icon name="chevron" className="h-4 w-4 rotate-180" />
          </Link>
        </header>

        <div className="flex gap-1 overflow-x-auto border-b border-white/8 bg-[#08060f] px-2 py-2 [scrollbar-width:none]">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-[11.5px] font-bold transition ${
                tab === t.id ? "bg-gradient-to-l from-violet to-neon text-black" : "text-muted hover:text-cream"
              }`}
            >
              <Icon name={t.icon} className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        <div className="screen px-4 py-4">
          {msg && <p className="pop-in mb-3 rounded-xl border border-lime/40 bg-lime/10 px-3 py-2 text-[12px] font-bold text-lime">{msg}</p>}
          {err && (
            <p className="mb-3 flex items-start justify-between gap-2 rounded-xl border border-magenta/40 bg-magenta/10 px-3 py-2 text-[12px] font-bold text-[#ff9ec2]">
              {err}
              <button onClick={() => setErr("")} aria-label="إغلاق">
                <Icon name="x" className="h-3.5 w-3.5" />
              </button>
            </p>
          )}

          {!data ? (
            <p className="flex items-center justify-center gap-2 py-16 text-[12px] text-muted">
              <Spinner className="h-4 w-4" /> جارٍ تحميل بيانات اللوحة…
            </p>
          ) : tab === "overview" ? (
            <Overview data={data} />
          ) : tab === "content" ? (
            <Content
              games={data.games}
              busy={busy}
              onAdd={() => setEditor({ ...EMPTY_FORM, id: 0 })}
              onEdit={(g) =>
                setEditor({
                  id: g.id,
                  title: g.title,
                  titleEn: g.titleEn,
                  slug: g.slug,
                  platform: g.platform,
                  category: g.category,
                  developer: g.developer,
                  description: g.description,
                  coverUrl: g.coverUrl,
                  videoUrl: g.videoUrl,
                  gallery: g.gallery.join("\n"),
                  sizeMb: g.sizeMb,
                  version: g.version,
                  androidVersion: g.androidVersion,
                  releaseYear: g.releaseYear,
                  downloadUrl: g.downloadUrl,
                  apkUrl: g.apkUrl,
                  tags: g.tags.join("، "),
                  featured: g.featured,
                  isNew: g.isNew,
                  offer: g.offer,
                  onlineMode: g.onlineMode,
                  graphics: g.graphics,
                  requirements: Object.entries(g.requirements)
                    .map(([k, v]) => `${k}=${v}`)
                    .join("\n"),
                })
              }
              onDelete={(id, title) => {
                if (confirm(`حذف «${title}» نهائيًا؟`)) mutate("game.delete", { id }, "تم حذف العنصر");
              }}
            />
          ) : tab === "users" ? (
            <Users users={data.users} mutate={mutate} busy={busy} />
          ) : tab === "traffic" ? (
            <Traffic data={data} games={data.games} users={data.users} />
          ) : tab === "ai" ? (
            <AiProjects projects={data.projects} users={data.users} />
          ) : tab === "news" ? (
            <News items={data.announcements} mutate={mutate} busy={busy} />
          ) : (
            <Settings
              providers={data.providers}
              busy={busy}
              settings={data.settings}
              onSave={(patch, m) => mutate("settings.save", patch, m)}
              onUpload={(f) => uploadFile(f, "generic")}
              fileRef={fileRef}
            />
          )}
        </div>

        <Sheet open={Boolean(editor)} onClose={() => setEditor(null)} title={editor?.id ? "تعديل عنصر" : "إضافة لعبة / تطبيق"}>
          {editor && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <Input label="العنوان (عربي)" value={editor.title} onChange={(v) => setEditor({ ...editor, title: v })} />
                <Input label="العنوان (إنجليزي)" value={editor.titleEn} onChange={(v) => setEditor({ ...editor, titleEn: v })} />
                <Input label="المعرّف slug" value={editor.slug} onChange={(v) => setEditor({ ...editor, slug: v })} dir="ltr" />
                <Input label="المطوّر" value={editor.developer} onChange={(v) => setEditor({ ...editor, developer: v })} />
                <Select
                  label="القسم"
                  value={editor.platform}
                  onChange={(v) => setEditor({ ...editor, platform: v })}
                  options={[
                    ["pc", "ألعاب PC"],
                    ["mobile", "ألعاب جوال"],
                    ["mix", "تطبيقات MIX"],
                    ["ai", "ذكاء اصطناعي"],
                  ]}
                />
                <Input label="التصنيف" value={editor.category} onChange={(v) => setEditor({ ...editor, category: v })} />
                <Input label="الحجم (MB)" type="number" value={String(editor.sizeMb)} onChange={(v) => setEditor({ ...editor, sizeMb: Number(v) })} />
                <Input label="الإصدار" value={editor.version} onChange={(v) => setEditor({ ...editor, version: v })} />
                <Input label="أندرويد المطلوب" value={editor.androidVersion} onChange={(v) => setEditor({ ...editor, androidVersion: v })} />
                <Input label="سنة الإصدار" type="number" value={String(editor.releaseYear)} onChange={(v) => setEditor({ ...editor, releaseYear: Number(v) })} />
                <Input label="نسبة الخصم %" type="number" value={String(editor.offer)} onChange={(v) => setEditor({ ...editor, offer: Number(v) })} />
                <Input label="نمط الاتصال" value={editor.onlineMode} onChange={(v) => setEditor({ ...editor, onlineMode: v })} />
                <Input label="الرسوميات" value={editor.graphics} onChange={(v) => setEditor({ ...editor, graphics: v })} />
                <Input label="الوسوم (مفصولة بفاصلة)" value={editor.tags} onChange={(v) => setEditor({ ...editor, tags: v })} />
              </div>

              <TextArea label="الوصف" value={editor.description} onChange={(v) => setEditor({ ...editor, description: v })} rows={4} />
              <TextArea label="متطلبات التشغيل (سطر لكل مطلب بصيغة المفتاح=القيمة)" value={editor.requirements} onChange={(v) => setEditor({ ...editor, requirements: v })} rows={5} />
              <TextArea label="روابط المعرض (سطر لكل رابط)" value={editor.gallery} onChange={(v) => setEditor({ ...editor, gallery: v })} rows={3} />

              <Input label="رابط فيديو اللعبة (MP4/YouTube embed)" value={editor.videoUrl} onChange={(v) => setEditor({ ...editor, videoUrl: v })} dir="ltr" />
              <Input label="رابط التحميل الرسمي" value={editor.downloadUrl} onChange={(v) => setEditor({ ...editor, downloadUrl: v })} dir="ltr" />
              <Input label="رابط ملف APK" value={editor.apkUrl} onChange={(v) => setEditor({ ...editor, apkUrl: v })} dir="ltr" />

              <div>
                <span className="mb-1 block text-[11px] font-bold text-muted">صورة الغلاف</span>
                <div className="flex items-center gap-2">
                  <Input label="" value={editor.coverUrl} onChange={(v) => setEditor({ ...editor, coverUrl: v })} dir="ltr" />
                  <input ref={coverRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && uploadFile(e.target.files[0], "cover")} />
                  <button onClick={() => coverRef.current?.click()} className="btn-ghost shrink-0 rounded-xl px-3 py-2.5 text-[11.5px] font-bold">
                    <Icon name="upload" className="h-4 w-4" />
                  </button>
                </div>
                {editor.coverUrl && <img src={editor.coverUrl} alt="معاينة الغلاف" className="mt-2 h-24 w-full rounded-xl border border-white/10 object-cover" />}
              </div>

              <div className="flex gap-2">
                <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-[12px] font-bold">
                  <input type="checkbox" checked={editor.featured} onChange={(e) => setEditor({ ...editor, featured: e.target.checked })} className="h-4 w-4 accent-fuchsia-500" />
                  مميز في الرئيسية
                </label>
                <label className="flex flex-1 cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-[12px] font-bold">
                  <input type="checkbox" checked={editor.isNew} onChange={(e) => setEditor({ ...editor, isNew: e.target.checked })} className="h-4 w-4 accent-cyan-400" />
                  جديد
                </label>
              </div>

              <button onClick={saveGame} disabled={busy} className="btn-neon w-full rounded-xl py-3 text-[13px] disabled:opacity-60">
                {busy ? <Spinner className="mx-auto h-4 w-4" /> : editor.id ? "حفظ التعديلات" : "إضافة إلى المتجر"}
              </button>
            </div>
          )}
        </Sheet>
      </div>
    </div>
  );
}

/* --------------------------------- inputs --------------------------------- */

function Input({ label, value, onChange, type = "text", dir }: { label: string; value: string; onChange: (v: string) => void; type?: string; dir?: string }) {
  return (
    <label className="block">
      {label && <span className="mb-1 block text-[11px] font-bold text-muted">{label}</span>}
      <input type={type} dir={dir} value={value} onChange={(e) => onChange(e.target.value)} className="field w-full rounded-xl px-3 py-2.5 text-[12.5px] outline-none" />
    </label>
  );
}

function TextArea({ label, value, onChange, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-bold text-muted">{label}</span>
      <textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} className="field w-full resize-y rounded-xl px-3 py-2.5 text-[12.5px] leading-relaxed outline-none" />
    </label>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-bold text-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="field w-full rounded-xl px-3 py-2.5 text-[12.5px] outline-none">
        {options.map(([v, l]) => (
          <option key={v} value={v} className="bg-ink2">
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

/* -------------------------------- sections -------------------------------- */

function Overview({ data }: { data: Payload }) {
  const s = data.stats;
  const cards = [
    { label: "عناصر المتجر", value: s.games, icon: "gamepad", tone: "text-neon" },
    { label: "المستخدمون", value: s.users, icon: "users", tone: "text-violet2" },
    { label: "إجمالي التحميلات", value: s.downloads, icon: "download", tone: "text-lime" },
    { label: "مشاريع AI", value: s.projects, icon: "sparkles", tone: "text-magenta" },
    { label: "الطلبات", value: s.orders, icon: "folder", tone: "text-gold" },
    { label: "الإيرادات (سنت)", value: s.revenue, icon: "coins", tone: "text-lime" },
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {cards.map((c) => (
          <div key={c.label} className="panel rounded-2xl px-2.5 py-3 text-center">
            <Icon name={c.icon} className={`mx-auto h-4 w-4 ${c.tone}`} />
            <p className={`mt-1 font-mono text-[18px] font-black ${c.tone}`}>
              <CountUp to={c.value} />
            </p>
            <p className="text-[9.5px] leading-tight text-muted">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="panel rounded-2xl p-3.5">
        <p className="mb-2 font-display text-[13.5px] font-bold">توزيع المحتوى</p>
        {[
          ["ألعاب PC", s.pc, "#22d3ee"],
          ["ألعاب الجوال", s.mobile, "#b6ff3d"],
          ["تطبيقات MIX", s.mix, "#a855f7"],
          ["تطبيقات AI", s.ai, "#e0339a"],
        ].map(([label, v, color]) => (
          <div key={String(label)} className="mb-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted">{label as string}</span>
              <span className="font-mono font-bold" style={{ color: color as string }}>
                {v as number}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/8">
              <div className="bar-grow h-full rounded-full" style={{ width: `${Math.max(4, ((v as number) / Math.max(1, s.games)) * 100)}%`, background: color as string }} />
            </div>
          </div>
        ))}
      </div>

      <div className="panel rounded-2xl p-3.5">
        <p className="mb-2 font-display text-[13.5px] font-bold">أعلى 5 عناصر تحميلاً</p>
        {[...data.games]
          .sort((a, b) => b.downloads - a.downloads)
          .slice(0, 5)
          .map((g, i) => (
            <div key={g.id} className="flex items-center gap-2.5 border-b border-white/5 py-2 last:border-0">
              <span className="font-mono text-[12px] font-bold text-gold">#{i + 1}</span>
              <img src={g.coverUrl} alt="" className="h-8 w-8 rounded-lg object-cover" loading="lazy" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 block text-[12px] font-bold">{g.title}</span>
                <span className="block text-[10px] text-muted">{g.platform.toUpperCase()} · {g.category}</span>
              </span>
              <span className="font-mono text-[11px] text-neon">{g.downloads.toLocaleString("ar-EG")}</span>
            </div>
          ))}
      </div>

      <div className="panel rounded-2xl p-3.5">
        <p className="mb-2 font-display text-[13.5px] font-bold">مستخدمو Premium والتقييمات</p>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-black/40 px-3 py-2.5 text-center">
            <p className="font-mono text-[20px] font-black text-gold">{s.premiumUsers}</p>
            <p className="text-[10px] text-muted">مشترك Premium</p>
          </div>
          <div className="rounded-xl bg-black/40 px-3 py-2.5 text-center">
            <p className="font-mono text-[20px] font-black text-lime">{s.votes.toLocaleString("ar-EG")}</p>
            <p className="text-[10px] text-muted">تقييم مستخدم</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Content({
  games,
  onAdd,
  onEdit,
  onDelete,
  busy,
}: {
  games: AdminGame[];
  onAdd: () => void;
  onEdit: (g: AdminGame) => void;
  onDelete: (id: number, title: string) => void;
  busy: boolean;
}) {
  const [q, setQ] = useState("");
  const list = games.filter((g) => !q || g.title.includes(q) || g.titleEn.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="field flex flex-1 items-center gap-2 rounded-xl px-3 py-2.5">
          <Icon name="search" className="h-4 w-4 text-neon" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث في المحتوى…" className="w-full bg-transparent text-[12.5px] outline-none" />
        </div>
        <button onClick={onAdd} className="btn-neon flex items-center gap-1.5 rounded-xl px-3.5 text-[12px]">
          <Icon name="plus" className="h-4 w-4" strokeWidth={2.5} /> إضافة
        </button>
      </div>
      <p className="text-[11px] text-muted">{list.length} عنصر · اضغط للتعديل أو الحذف</p>
      {list.map((g) => (
        <div key={g.id} className="panel flex items-center gap-3 rounded-2xl p-2.5">
          <img src={g.coverUrl} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" loading="lazy" />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-[12.5px] font-bold">{g.title}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-1">
              <Badge tone={g.platform === "pc" ? "neon" : g.platform === "mobile" ? "lime" : g.platform === "ai" ? "magenta" : "violet"}>{g.platform.toUpperCase()}</Badge>
              <span className="text-[10px] text-muted">{g.category}</span>
              <span className="text-[10px] text-muted">· {g.downloads.toLocaleString("ar-EG")} تحميل</span>
            </p>
          </div>
          <button onClick={() => onEdit(g)} disabled={busy} className="grid h-8 w-8 place-items-center rounded-lg border border-neon/35 text-neon" aria-label="تعديل">
            <Icon name="edit" className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => onDelete(g.id, g.title)} disabled={busy} className="grid h-8 w-8 place-items-center rounded-lg border border-magenta/35 text-magenta" aria-label="حذف">
            <Icon name="trash" className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function Users({ users, mutate, busy }: { users: AdminUser[]; mutate: (a: string, d: Record<string, unknown>, m?: string) => Promise<boolean>; busy: boolean }) {
  return (
    <div className="space-y-2.5">
      {users.map((u) => (
        <div key={u.id} className="panel rounded-2xl p-3">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet to-neon text-[13px] font-black text-black">
              {u.username.charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 text-[12.5px] font-bold">{u.username}</p>
              <p className="truncate font-mono text-[10px] text-muted" dir="ltr">
                {u.email}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              {u.role === "admin" ? <Badge tone="neon">مدير</Badge> : <Badge tone="violet">مستخدم</Badge>}
              {u.plan === "premium" ? <Badge tone="gold">PREM</Badge> : <Badge tone="dark">FREE</Badge>}
              {u.banned && <Badge tone="magenta">موقوف</Badge>}
            </div>
          </div>
          <div className="mt-2.5 grid grid-cols-4 gap-1.5">
            <button disabled={busy} onClick={() => mutate("user.update", { id: u.id, credits: u.credits + 50 }, "تمت إضافة 50 نقطة")} className="btn-ghost rounded-lg py-1.5 text-[10.5px] font-bold text-lime">
              +50 نقطة
            </button>
            <button disabled={busy} onClick={() => mutate("user.update", { id: u.id, plan: u.plan === "premium" ? "free" : "premium" }, "تم تغيير الخطة")} className="btn-ghost rounded-lg py-1.5 text-[10.5px] font-bold text-gold">
              {u.plan === "premium" ? "إلغاء PREM" : "ترقية PREM"}
            </button>
            <button disabled={busy} onClick={() => mutate("user.update", { id: u.id, role: u.role === "admin" ? "user" : "admin" }, "تم تغيير الدور")} className="btn-ghost rounded-lg py-1.5 text-[10.5px] font-bold text-neon">
              {u.role === "admin" ? "إلغاء الإدارة" : "منح الإدارة"}
            </button>
            <button disabled={busy} onClick={() => mutate("user.update", { id: u.id, banned: !u.banned }, u.banned ? "تم رفع الإيقاف" : "تم إيقاف الحساب")} className="btn-ghost rounded-lg py-1.5 text-[10.5px] font-bold text-magenta">
              {u.banned ? "رفع الإيقاف" : "إيقاف"}
            </button>
          </div>
          <p className="mt-2 font-mono text-[10px] text-muted">
            الرصيد: {u.credits} · انضم: {new Date(u.createdAt).toLocaleDateString("ar-EG")}
          </p>
        </div>
      ))}
    </div>
  );
}

function Traffic({ data, games, users }: { data: Payload; games: AdminGame[]; users: AdminUser[] }) {
  const gName = (id: number) => games.find((g) => g.id === id)?.title ?? `#${id}`;
  const uName = (id: number | null) => (id ? (users.find((u) => u.id === id)?.username ?? `#${id}`) : "ضيف");
  return (
    <div className="space-y-4">
      <div className="panel rounded-2xl p-3.5">
        <p className="mb-2 font-display text-[13.5px] font-bold">آخر التحميلات ({data.downloads.length})</p>
        {data.downloads.length === 0 ? (
          <Empty icon="download" title="لا تحميلات مسجّلة بعد" />
        ) : (
          data.downloads.slice(0, 20).map((d) => (
            <div key={d.id} className="flex items-center gap-2 border-b border-white/5 py-2 text-[11.5px] last:border-0">
              <Icon name="download" className="h-3.5 w-3.5 text-lime" />
              <span className="min-w-0 flex-1 truncate">{gName(d.gameId)}</span>
              <span className="shrink-0 text-muted">{uName(d.userId)}</span>
              <span className="shrink-0 font-mono text-[9.5px] text-muted">{new Date(d.createdAt).toLocaleDateString("ar-EG")}</span>
            </div>
          ))
        )}
      </div>
      <div className="panel rounded-2xl p-3.5">
        <p className="mb-2 font-display text-[13.5px] font-bold">الطلبات والاشتراكات ({data.orders.length})</p>
        {data.orders.length === 0 ? (
          <Empty icon="coins" title="لا طلبات بعد" />
        ) : (
          data.orders.map((o) => (
            <div key={o.id} className="flex items-center gap-2 border-b border-white/5 py-2 text-[11.5px] last:border-0">
              <Icon name={o.kind === "plan" ? "crown" : "coins"} className={`h-3.5 w-3.5 ${o.kind === "plan" ? "text-gold" : "text-neon"}`} />
              <span className="min-w-0 flex-1 truncate">{o.label}</span>
              <span className="shrink-0 text-muted">{uName(o.userId)}</span>
              <span className="shrink-0 font-mono text-[10px] text-lime">{(o.amount / 100).toFixed(2)}$</span>
              <span className="shrink-0 font-mono text-[9px] text-muted">{o.status}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function AiProjects({ projects, users }: { projects: AdminProject[]; users: AdminUser[] }) {
  const counts = projects.reduce<Record<string, number>>((a, p) => {
    a[p.kind] = (a[p.kind] ?? 0) + 1;
    return a;
  }, {});
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        {["game", "video", "music", "image"].map((k) => (
          <div key={k} className="panel rounded-xl px-2 py-2.5 text-center">
            <p className="font-mono text-[16px] font-black text-neon">{counts[k] ?? 0}</p>
            <p className="text-[9.5px] text-muted">{k === "game" ? "ألعاب" : k === "video" ? "فيديو" : k === "music" ? "أغانٍ" : "صور"}</p>
          </div>
        ))}
      </div>
      {projects.length === 0 ? (
        <Empty icon="sparkles" title="لا مشاريع مولّدة بعد" hint="كل عملية توليد من الاستوديو تُسجَّل هنا مع المستخدم والمحرك المستخدَم." />
      ) : (
        projects.map((p) => (
          <div key={p.id} className="panel rounded-2xl p-3">
            <div className="flex items-center gap-2">
              <Badge tone={p.kind === "game" ? "neon" : p.kind === "video" ? "violet" : p.kind === "music" ? "magenta" : "lime"}>{p.kind.toUpperCase()}</Badge>
              <p className="min-w-0 flex-1 truncate text-[12.5px] font-bold">{p.title}</p>
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">{p.prompt}</p>
            <p className="mt-1 font-mono text-[9.5px] text-muted">
              المستخدم: {users.find((u) => u.id === p.userId)?.username ?? `#${p.userId}`} · المحرك: {p.engine} · {new Date(p.createdAt).toLocaleString("ar-EG")}
            </p>
          </div>
        ))
      )}
    </div>
  );
}

function News({ items, mutate, busy }: { items: AdminAnn[]; mutate: (a: string, d: Record<string, unknown>, m?: string) => Promise<boolean>; busy: boolean }) {
  const [form, setForm] = useState({ title: "", body: "", type: "news" });
  return (
    <div className="space-y-3">
      <div className="panel rounded-2xl p-3.5">
        <p className="mb-2 font-display text-[13.5px] font-bold">إضافة إعلان / تحديث</p>
        <div className="space-y-2">
          <Input label="العنوان" value={form.title} onChange={(v) => setForm({ ...form, title: v })} />
          <TextArea label="النص" value={form.body} onChange={(v) => setForm({ ...form, body: v })} rows={2} />
          <Select
            label="النوع"
            value={form.type}
            onChange={(v) => setForm({ ...form, type: v })}
            options={[
              ["news", "خبر"],
              ["offer", "عرض"],
              ["update", "تحديث"],
            ]}
          />
          <button
            disabled={busy || !form.title.trim()}
            onClick={async () => {
              const ok = await mutate("announcement.save", form, "تم نشر الإعلان");
              if (ok) setForm({ title: "", body: "", type: "news" });
            }}
            className="btn-neon w-full rounded-xl py-2.5 text-[12.5px] disabled:opacity-50"
          >
            نشر في الصفحة الرئيسية
          </button>
        </div>
      </div>
      {items.map((a) => (
        <div key={a.id} className="panel flex items-center gap-2.5 rounded-2xl p-3">
          <Badge tone={a.type === "offer" ? "lime" : a.type === "update" ? "neon" : "violet"}>{a.type}</Badge>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-[12.5px] font-bold">{a.title}</p>
            <p className="line-clamp-1 text-[10.5px] text-muted">{a.body}</p>
          </div>
          <button disabled={busy} onClick={() => mutate("announcement.save", { id: a.id, title: a.title, body: a.body, type: a.type, active: !a.active }, "تم التغيير")} className="grid h-8 w-8 place-items-center rounded-lg border border-neon/35 text-neon" aria-label="تفعيل">
            <Icon name={a.active ? "eye" : "check"} className="h-3.5 w-3.5" />
          </button>
          <button disabled={busy} onClick={() => confirm("حذف الإعلان؟") && mutate("announcement.delete", { id: a.id }, "تم الحذف")} className="grid h-8 w-8 place-items-center rounded-lg border border-magenta/35 text-magenta" aria-label="حذف">
            <Icon name="trash" className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function Settings({
  providers,
  onUpload,
  busy,
  fileRef,
  settings,
  onSave,
}: {
  providers: Provider[];
  onUpload: (f: File) => void;
  busy: boolean;
  fileRef: React.RefObject<HTMLInputElement | null>;
  settings: AppSettings;
  onSave: (patch: Record<string, unknown>, msg?: string) => Promise<boolean>;
}) {
  const [costs, setCosts] = useState<Record<string, number>>(settings.aiCosts);
  const [tools, setTools] = useState<Record<string, boolean>>(settings.toolsEnabled);
  const [signup, setSignup] = useState(settings.signupCredits);
  const [premium, setPremium] = useState(settings.premiumCredits);
  const [maint, setMaint] = useState(settings.maintenance);
  const KINDS: [string, string][] = [
    ["game", "صانع الألعاب"],
    ["video", "مولّد الفيديو"],
    ["music", "مولّد الموسيقى"],
    ["image", "مولّد الصور"],
  ];
  return (
    <div className="space-y-4">
      <div className="panel rounded-2xl p-3.5">
        <p className="mb-1 font-display text-[13.5px] font-bold">إدارة أدوات الذكاء الاصطناعي</p>
        <p className="mb-3 text-[11px] leading-relaxed text-muted">
          تحكّم في تكلفة كل أداة بالنقاط، وفي تفعيلها للمستخدمين. التغييرات تُطبَّق فورًا على الاستوديو وعلى خصم الرصيد في الخادم.
        </p>
        <div className="space-y-2">
          {KINDS.map(([k, label]) => (
            <div key={k} className="flex items-center gap-2.5 rounded-xl bg-black/35 px-3 py-2.5">
              <span className="min-w-0 flex-1 text-[12px] font-bold">{label}</span>
              <input
                type="number"
                min={0}
                max={500}
                value={costs[k] ?? 0}
                onChange={(e) => setCosts({ ...costs, [k]: Number(e.target.value) })}
                className="field w-16 rounded-lg px-2 py-1.5 text-center font-mono text-[12px] outline-none"
              />
              <span className="text-[10px] text-muted">نقطة</span>
              <button
                onClick={() => setTools({ ...tools, [k]: !tools[k] })}
                className={`rounded-lg border px-2.5 py-1.5 text-[10.5px] font-bold transition ${
                  tools[k] ? "border-lime/45 bg-lime/12 text-lime" : "border-magenta/45 bg-magenta/12 text-magenta"
                }`}
              >
                {tools[k] ? "مفعّلة" : "موقوفة"}
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-muted">نقاط التسجيل المجانية</span>
            <input type="number" value={signup} onChange={(e) => setSignup(Number(e.target.value))} className="field w-full rounded-xl px-3 py-2.5 font-mono text-[12.5px] outline-none" />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold text-muted">رصيد Premium الشهري</span>
            <input type="number" value={premium} onChange={(e) => setPremium(Number(e.target.value))} className="field w-full rounded-xl px-3 py-2.5 font-mono text-[12.5px] outline-none" />
          </label>
        </div>
        <label className="mt-2.5 flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-[12px] font-bold">
          <input type="checkbox" checked={maint} onChange={(e) => setMaint(e.target.checked)} className="h-4 w-4 accent-fuchsia-500" />
          وضع الصيانة للاستوديو (يوقف كل عمليات التوليد)
        </label>
        <button
          disabled={busy}
          onClick={() => onSave({ aiCosts: costs, toolsEnabled: tools, signupCredits: signup, premiumCredits: premium, maintenance: maint }, "تم حفظ إعدادات الذكاء الاصطناعي")}
          className="btn-neon mt-3 w-full rounded-xl py-2.5 text-[12.5px] disabled:opacity-60"
        >
          {busy ? <Spinner className="mx-auto h-4 w-4" /> : "حفظ إعدادات الأدوات والاشتراكات"}
        </button>
      </div>
      <div className="panel rounded-2xl p-3.5">
        <p className="mb-1 font-display text-[13.5px] font-bold">حالة مفاتيح مزوّدي الذكاء الاصطناعي</p>
        <p className="mb-3 text-[11px] leading-relaxed text-muted">
          تُقرأ المفاتيح من متغيرات بيئة الخادم فقط ولا تصل إلى المتصفح أبدًا. عند غياب أي مفتاح يعمل محرك GameVerse المحلي تلقائيًا.
        </p>
        {providers.map((p) => (
          <div key={p.name} className="flex items-center gap-2.5 border-b border-white/5 py-2 last:border-0">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${p.active ? "bg-lime shadow-[0_0_10px_2px_rgba(182,255,61,.6)]" : "bg-white/20"}`} />
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold">{p.name}</p>
              <p className="line-clamp-1 text-[10px] text-muted">{p.use}</p>
            </div>
            <span className="shrink-0 font-mono text-[9px] text-muted">{p.envKey}</span>
          </div>
        ))}
      </div>

      <div className="panel rounded-2xl p-3.5">
        <p className="mb-1 font-display text-[13.5px] font-bold">رفع الملفات (صور / APK / فيديو)</p>
        <p className="mb-3 text-[11px] leading-relaxed text-muted">
          يُحفظ الملف على خادم التطبيق داخل مجلد <span className="font-mono text-neon">/public/uploads</span> باسم عشوائي آمن، بحد أقصى
          80MB، مع تحقق من نوع الملف.
        </p>
        <input ref={fileRef} type="file" hidden onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} />
        <button onClick={() => fileRef.current?.click()} disabled={busy} className="btn-neon flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[12.5px] disabled:opacity-60">
          {busy ? <Spinner className="h-4 w-4" /> : <Icon name="upload" className="h-4 w-4" />}
          اختيار ملف ورفعه
        </button>
      </div>

      <div className="panel rounded-2xl p-3.5">
        <p className="mb-2 font-display text-[13.5px] font-bold">بناء تطبيق أندرويد (APK)</p>
        <ol className="space-y-1.5 text-[11.5px] leading-relaxed text-cream/75">
          <li>1. التطبيق مهيّء كـ PWA كاملة (manifest + service worker + أيقونات) ويمكن تثبيته مباشرة من Chrome على أندرويد.</li>
          <li>2. لإنتاج APK حقيقي: <span className="font-mono text-neon" dir="ltr">npm i @capacitor/core @capacitor/cli @capacitor/android</span></li>
          <li>3. ثم <span className="font-mono text-neon" dir="ltr">npx cap init "GAMEVERSE AI" app.gameverse.ai --web-dir=out</span></li>
          <li>4. ثم <span className="font-mono text-neon" dir="ltr">npx cap add android &amp;&amp; npx cap sync &amp;&amp; npx cap open android</span></li>
          <li>5. من Android Studio: Build ← Build APK(s)، أو استخدم <span className="font-mono text-neon" dir="ltr">npx @bubblewrap/cli init --manifest https://your-domain/manifest.webmanifest</span> لإنتاج TWA موقّع.</li>
        </ol>
      </div>
    </div>
  );
}
