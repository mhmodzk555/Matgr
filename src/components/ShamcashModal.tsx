"use client";
import { useState } from "react";

export type ShamcashPackageKey =
  | "credits_100"
  | "credits_460"
  | "credits_1500"
  | "plan_premium";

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const res = await fetch("/api/billing/shamcash/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, packageKey, referenceCode, proofUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data?.error || "تعذر إرسال الطلب");
      } else {
        setMsg(`تم تسجيل الطلب #${data.order?.id} بانتظار مطابقة التحويل.`);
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
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-xl border border-purple-500/40 bg-zinc-950 p-4 text-white"
    >
      <div className="font-bold">
        تحويل شام كاش — {label} (${amount})
      </div>
      <div className="text-sm opacity-80">حساب الاستلام: {receiveAccount}</div>
      <input
        required
        value={referenceCode}
        onChange={(e) => setReferenceCode(e.target.value)}
        placeholder="رقم العملية / المرجع"
        className="w-full rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
      />
      <input
        value={proofUrl}
        onChange={(e) => setProofUrl(e.target.value)}
        placeholder="رابط صورة الإيصال (اختياري)"
        className="w-full rounded border border-zinc-700 bg-zinc-900 px-3 py-2 text-white"
      />
      <div className="flex gap-2">
        <button
          disabled={loading}
          type="submit"
          className="rounded bg-purple-600 px-4 py-2 text-white disabled:opacity-50"
        >
          {loading ? "جاري الإرسال..." : "إرسال طلب التحويل"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-zinc-700 px-3 py-2"
        >
          إغلاق
        </button>
      </div>
      {msg && <p className="text-sm text-amber-300">{msg}</p>}
    </form>
  );
}
