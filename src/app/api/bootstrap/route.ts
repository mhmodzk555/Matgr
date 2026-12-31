import { handleApiError, getCurrentUser } from "@/lib/auth";
import { getBootstrap } from "@/lib/data";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSeeded();
    const user = await getCurrentUser();
    const data = await getBootstrap(user?.id ?? null);
    return Response.json({ ok: true, user, data });
  } catch (err) {
    return handleApiError(err);
  }
}
