"use client";

import { useEffect } from "react";
import { Icon } from "@/components/ui";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("GAMEVERSE error boundary:", error);
  }, [error]);

  return (
    <div className="stage">
      <div className="device noise grid place-items-center px-6 text-center">
        <div>
          <span className="floaty mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl border border-magenta/40 bg-magenta/10 text-magenta">
            <Icon name="bolt" className="h-8 w-8" />
          </span>
          <h1 className="font-display text-[22px] font-black leading-tight">حدث خلل مفاجئ</h1>
          <p className="mx-auto mt-2 max-w-[38ch] text-[13px] leading-relaxed text-muted">
            تعذّر عرض هذا الجزء من التطبيق. بياناتك ومحفوظاتك آمنة في قاعدة البيانات — أعد المحاولة وسيُستأنف كل شيء.
          </p>
          {error.digest && <p className="mt-2 font-mono text-[10px] text-muted" dir="ltr">ref: {error.digest}</p>}
          <div className="mt-5 flex flex-col gap-2">
            <button onClick={reset} className="btn-neon rounded-xl px-6 py-3 text-[13px]">
              إعادة المحاولة
            </button>
            <a href="/" className="btn-ghost rounded-xl px-6 py-3 text-[13px] font-bold">
              العودة إلى الرئيسية
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
