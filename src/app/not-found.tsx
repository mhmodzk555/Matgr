import Link from "next/link";
import { Icon } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="stage">
      <div className="device noise grid place-items-center px-6 text-center">
        <div>
          <p className="font-mono text-[64px] font-black leading-none text-transparent bg-gradient-to-l from-violet2 via-neon to-magenta bg-clip-text">404</p>
          <h1 className="mt-2 font-display text-[21px] font-black">هذه الشاشة غير موجودة</h1>
          <p className="mx-auto mt-2 max-w-[36ch] text-[13px] leading-relaxed text-muted">
            الرابط الذي فتحته لا يعود لأي قسم في GAMEVERSE AI. المتجر والاستوديو وحسابك كلها على بعد ضغطة واحدة.
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <Link href="/" className="btn-neon rounded-xl px-6 py-3 text-[13px]">
              <span className="flex items-center justify-center gap-2">
                <Icon name="home" className="h-4 w-4" filled strokeWidth={0} />
                الذهاب إلى الرئيسية
              </span>
            </Link>
            <Link href="/?tab=studio" className="btn-ghost rounded-xl px-6 py-3 text-[13px] font-bold">
              فتح استوديو الذكاء الاصطناعي
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
