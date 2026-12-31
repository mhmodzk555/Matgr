"use client";

import { createContext, useContext } from "react";
import type { Game, ProjectKind, User } from "@/lib/types";

export type Tab = "home" | "games" | "apps" | "studio" | "me";

export type AiMeta = {
  costs: Record<string, number>;
  tools: Record<string, boolean>;
  maintenance?: boolean;
};

export type AppCtx = {
  ai: AiMeta;
  refreshAi: () => Promise<void>;
  user: User | null;
  setUser: (u: User | null) => void;
  refreshUser: () => Promise<void>;
  toast: (msg: string, tone?: "ok" | "err" | "info") => void;
  tab: Tab;
  setTab: (t: Tab) => void;
  openGame: (g: Game) => void;
  openTool: (k: ProjectKind) => void;
  openAuth: () => void;
  requireAuth: (why?: string) => boolean;
  platformFilter: string[];
  setPlatformFilter: (p: string[]) => void;
  query: string;
  setQuery: (q: string) => void;
};

export const AppContext = createContext<AppCtx | null>(null);

export function useApp(): AppCtx {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppContext");
  return ctx;
}
