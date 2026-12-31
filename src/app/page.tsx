import AppShell from "@/components/AppShell";
import { getCurrentUser } from "@/lib/auth";
import { getBootstrap } from "@/lib/data";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureSeeded();
  const user = await getCurrentUser();
  const data = await getBootstrap(user?.id ?? null);
  return <AppShell initialUser={user} initialData={data} />;
}
