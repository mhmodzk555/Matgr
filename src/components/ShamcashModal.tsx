"use client";

import { useState } from "react";

export type ShamcashPackageKey =
  | "plan_premium"
  | "credits_100"
  | "credits_460"
  | "credits_1500";

export function ShamcashModal({
  userId,
  packageKey,
  label,
  amount,
  receiveAccount,
  onClose,
}: {
  userId: number;
  packageKey: ShamcashPackageKey;
  label: string;
  amount: number;
  receiveAccount: string;
  onClose: () => void;
}) {
  const [referenceCode, setReferenceCode] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function copyAccount() {
    try {
      await navigator.clipboard.writeText(receiveAccount);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setMsg("تعذر النسخ التلقائي — انسخ رقم الحساب يدوياً.");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/billing/shamcash/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          packageKey,
          referenceCode: referenceCode.trim(),
          proofUrl: proofUrl.trim(),
        }),
      });

      const text = await res.text();
      let data: { id?: number | string; error?: string } | null = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }

      if (!res.ok) {
        setMsg(data?.error || `تعذر إرسال الطلب (HTTP ${res.status})`);
      } else {
        setMsg(`تم تسجيل الطلب #${data?.id ?? "-"}. بانتظار مطابقة التحويل.`);
        setReferenceCode("");
        setProofUrl("");
      }
    } catch {
      setMsg("حدث خطأ في الاتصال");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-3 rounded-2xl border border-purple-500/40 bg-zinc-950 p-4 text-white shadow-2xl"
      >
        <div className="text-[15px] font-bold">
          تحويل شام كاش — {label} (${amount})
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-2">
          <div className="min-w-0">
            <p className="text-[11px] text-zinc-400">حساب الاستلام</p>
            <p className="truncate font-mono text-[12px] text-purple-200" dir="ltr">
              {receiveAccount}
            </p>
          </div>
          <button
            type="button"
            onClick={copyAccount}
            className="shrink-0 rounded-lg border border-purple-500/40 bg-purple-950/60 px-2.5 py-1 text-[11px] font-bold text-purple-200"
          >
            {copied ? "تم النسخ" : "نسخ"}
          </button>
        </div>

        <input
          required
          value={referenceCode}
          onChange={(e) => setReferenceCode(e.target.value)}
          placeholder="رقم العملية / المرجع"
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-purple-500"
        />

        <input
          value={proofUrl}
          onChange={(e) => setProofUrl(e.target.value)}
          placeholder="رابط صورة الإيصال (اختياري)"
          className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-white outline-none focus:border-purple-500"
        />

        <div className="flex gap-2">
          <button
            disabled={loading}
            type="submit"
            className="flex-1 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-purple-500 disabled:opacity-50"
          >
            {loading ? "جاري الإرسال..." : "إرسال طلب التحويل"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-zinc-700 px-4 py-2.5 text-sm text-zinc-200 hover:bg-zinc-900"
          >
            إغلاق
          </button>
        </div>

        {msg && <p className="text-sm text-amber-300">{msg}</p>}
      </form>
    </div>
  );
}
