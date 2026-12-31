import Link from "next/link";
import AdminPanel from "@/components/AdminPanel";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";
import { Icon } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await ensureSeeded();
  const user = await getCurrentUser();

  if (!user || user.role !== "admin") {
    return (
      <div className="stage">
        <div className="device noise grid place-items-center px-6 text-center">
          <div>
            <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl border border-magenta/40 bg-magenta/10 text-magenta">
              <Icon name="lock" className="h-8 w-8" />
            </span>
            <h1 className="font-display text-[22px] font-black">لوحة تحكم المدير</h1>
            <p className="mx-auto mt-2 max-w-[38ch] text-[13px] leading-relaxed text-muted">
              هذه المنطقة محجوزة لصاحب التطبيق. سجّل الدخول بحساب المدير للوصول:
            </p>
            <p className="mt-3 rounded-xl border border-white/10 bg-black/40 px-3 py-2 font-mono text-[11.5px] text-neon" dir="ltr">
              admin@gameverse.app · Admin@12345
            </p>
            <Link href="/" className="btn-neon mt-5 inline-block rounded-xl px-6 py-3 text-[13px]">
              العودة إلى التطبيق
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <AdminPanel user={user} />;
}
