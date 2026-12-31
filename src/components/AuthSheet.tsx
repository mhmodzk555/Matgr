"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";
import { Icon, Sheet, Spinner } from "@/components/ui";

const DEMO = [
  { label: "حساب المدير", email: "admin@gameverse.app", pass: "Admin@12345", tone: "#22d3ee" },
  { label: "حساب تجريبي", email: "demo@gameverse.app", pass: "Demo@12345", tone: "#a855f7" },
];

export default function AuthSheet({
  open,
  onClose,
  onAuthed,
}: {
  open: boolean;
  onClose: () => void;
  onAuthed: (u: User) => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [show, setShow] = useState(false);

  const submit = async () => {
    setErr("");
    setBusy(true);
    try {
      const r = await api<{ user: User; bonus?: number }>(`/api/auth/${mode}`, {
        method: "POST",
        body: { email, username: username || email.split("@")[0], password },
      });
      onAuthed(r.user);
      onClose();
      setPassword("");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "تعذّر إتمام العملية");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title={mode === "login" ? "تسجيل الدخول" : "إنشاء حساب جديد"}>
      <div className="mb-4 flex gap-1.5 rounded-xl border border-white/10 bg-black/40 p-1.5">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            onClick={() => {
              setMode(m);
              setErr("");
            }}
            className={`flex-1 rounded-lg py-2 text-[12.5px] font-extrabold transition ${
              mode === m ? "bg-gradient-to-l from-violet to-neon text-black" : "text-muted"
            }`}
          >
            {m === "login" ? "دخول" : "حساب جديد"}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {mode === "register" && (
          <label className="block">
            <span className="mb-1 block text-[11.5px] font-bold text-muted">اسم المستخدم</span>
            <span className="field flex items-center gap-2 rounded-xl px-3 py-2.5">
              <Icon name="user" className="h-4 w-4 text-violet2" />
              <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="مثال: صقر_الألعاب" className="w-full bg-transparent text-[13px] outline-none" />
            </span>
          </label>
        )}
        <label className="block">
          <span className="mb-1 block text-[11.5px] font-bold text-muted">البريد الإلكتروني</span>
          <span className="field flex items-center gap-2 rounded-xl px-3 py-2.5">
            <Icon name="mail" className="h-4 w-4 text-neon" />
            <input dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@mail.com" className="w-full bg-transparent text-left text-[13px] outline-none" />
          </span>
        </label>
        <label className="block">
          <span className="mb-1 block text-[11.5px] font-bold text-muted">كلمة المرور</span>
          <span className="field flex items-center gap-2 rounded-xl px-3 py-2.5">
            <Icon name="lock" className="h-4 w-4 text-magenta" />
            <input dir="ltr" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="6 أحرف على الأقل" className="w-full bg-transparent text-left text-[13px] outline-none" />
            <button type="button" onClick={() => setShow((s) => !s)} className="text-muted hover:text-neon" aria-label="إظهار كلمة المرور">
              <Icon name="eye" className="h-4 w-4" />
            </button>
          </span>
        </label>
      </div>

      {err && (
        <p className="mt-3 rounded-xl border border-magenta/40 bg-magenta/10 px-3 py-2 text-[12px] font-semibold text-[#ff9ec2]">{err}</p>
      )}

      <button onClick={submit} disabled={busy} className="btn-neon mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-[13.5px] disabled:opacity-60">
        {busy ? <Spinner className="h-4 w-4" /> : <Icon name={mode === "login" ? "logout" : "sparkles"} className="h-4 w-4" strokeWidth={2.2} />}
        {mode === "login" ? "دخول" : "إنشاء الحساب والحصول على 60 نقطة"}
      </button>

      <div className="mt-4 rounded-2xl border border-white/10 bg-black/35 p-3">
        <p className="mb-2 text-[11px] font-bold text-muted">حسابات جاهزة للتجربة (موجودة فعلًا في قاعدة البيانات):</p>
        <div className="space-y-1.5">
          {DEMO.map((d) => (
            <button
              key={d.email}
              onClick={() => {
                setMode("login");
                setEmail(d.email);
                setPassword(d.pass);
                setErr("");
              }}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-right transition hover:border-neon/40"
            >
              <span>
                <span className="block text-[12px] font-bold" style={{ color: d.tone }}>
                  {d.label}
                </span>
                <span className="block font-mono text-[10px] text-muted" dir="ltr">
                  {d.email} · {d.pass}
                </span>
              </span>
              <Icon name="chevron" className="h-4 w-4 text-muted" />
            </button>
          ))}
        </div>
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-muted">
        <Icon name="shield" className="mt-[1px] h-3.5 w-3.5 shrink-0 text-neon" />
        كلمات المرور مُجزّأة بخوارزمية scrypt مع ملح عشوائي، والجلسات تُخزَّن في كوكيز httpOnly مشفّرة مع انتهاء صلاحية.
      </p>
    </Sheet>
  );
}
