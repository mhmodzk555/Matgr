import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings, type SettingsRow } from "@/db/schema";

export const DEFAULT_COSTS = { game: 15, video: 12, music: 8, image: 4 };
export const DEFAULT_TOOLS = { game: true, video: true, music: true, image: true };

export type AppSettings = {
  aiCosts: Record<string, number>;
  toolsEnabled: Record<string, boolean>;
  signupCredits: number;
  premiumCredits: number;
  maintenance: boolean;
};

export function toSettings(row: SettingsRow): AppSettings {
  return {
    aiCosts: { ...DEFAULT_COSTS, ...((row.aiCosts ?? {}) as Record<string, number>) },
    toolsEnabled: { ...DEFAULT_TOOLS, ...((row.toolsEnabled ?? {}) as Record<string, boolean>) },
    signupCredits: row.signupCredits,
    premiumCredits: row.premiumCredits,
    maintenance: row.maintenance,
  };
}

/** يضمن وجود صف الإعدادات ثم يعيده */
export async function getSettings(): Promise<AppSettings> {
  const rows = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  if (rows.length) return toSettings(rows[0]);
  const [row] = await db
    .insert(settings)
    .values({
      id: 1,
      aiCosts: DEFAULT_COSTS,
      toolsEnabled: DEFAULT_TOOLS,
      signupCredits: 60,
      premiumCredits: 500,
    })
    .returning();
  return toSettings(row);
}

export async function updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  await getSettings();
  const current = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  const row = current[0];
  const next = {
    aiCosts: patch.aiCosts ? { ...DEFAULT_COSTS, ...patch.aiCosts } : (row.aiCosts as Record<string, number>),
    toolsEnabled: patch.toolsEnabled ? { ...DEFAULT_TOOLS, ...patch.toolsEnabled } : (row.toolsEnabled as Record<string, boolean>),
    signupCredits: patch.signupCredits ?? row.signupCredits,
    premiumCredits: patch.premiumCredits ?? row.premiumCredits,
    maintenance: patch.maintenance ?? row.maintenance,
    updatedAt: new Date(),
  };
  await db.update(settings).set(next).where(eq(settings.id, 1));
  return toSettings({ ...row, ...next } as SettingsRow);
}
