export type Platform = "pc" | "mobile" | "mix" | "ai";

export type Game = {
  id: number;
  slug: string;
  title: string;
  titleEn: string;
  platform: Platform;
  category: string;
  developer: string;
  description: string;
  coverUrl: string;
  gallery: string[];
  videoUrl: string;
  sizeMb: number;
  version: string;
  androidVersion: string;
  releaseYear: number;
  requirements: Record<string, string>;
  rating: number;
  ratingCount: number;
  downloads: number;
  downloadUrl: string;
  apkUrl: string;
  tags: string[];
  featured: boolean;
  isNew: boolean;
  offer: number;
  onlineMode: string;
  graphics: string;
  createdAt: string;
  userRating?: number | null;
  isFavorite?: boolean;
};

export type User = {
  id: number;
  email: string;
  username: string;
  role: string;
  plan: string;
  credits: number;
  avatarColor: string;
  bio: string;
  createdAt: string;
};

export type Project = {
  id: number;
  kind: ProjectKind;
  title: string;
  prompt: string;
  engine: string;
  config: Record<string, unknown>;
  code: string;
  createdAt: string;
};

export type ProjectKind = "game" | "video" | "music" | "image";

export type Announcement = {
  id: number;
  title: string;
  body: string;
  type: string;
  createdAt: string;
};

export type Review = {
  id: number;
  username: string;
  avatarColor: string;
  value: number;
  comment: string;
  at: string;
};

export type Bootstrap = {
  suggested: Game[];
  featured: Game[];
  latest: Game[];
  top: Game[];
  offers: Game[];
  aiApps: Game[];
  announcements: Announcement[];
  counts: { pc: number; mobile: number; mix: number; ai: number; all: number };
};

export const PLATFORM_LABEL: Record<Platform, string> = {
  pc: "ألعاب الكمبيوتر PC",
  mobile: "ألعاب الجوال Mobile",
  mix: "التطبيقات والمتنوع MIX",
  ai: "تطبيقات الذكاء الاصطناعي",
};

export const MOBILE_CATEGORIES = [
  "الكل",
  "أكشن وحرب",
  "عالم مفتوح",
  "سيارات وسباقات",
  "استراتيجية",
  "محاكاة",
  "أوفلاين",
  "أونلاين",
  "ثلاثية الأبعاد",
  "مغامرات",
  "أركيد",
];

export const MIX_CATEGORIES = [
  "الكل",
  "تطبيقات أندرويد",
  "ذكاء اصطناعي",
  "تصميم ومونتاج",
  "أدوات الهاتف",
  "إنترنت وشبكات",
  "مشغلات وسائط",
  "أدوات المطورين",
  "محاكيات",
];

export const PC_CATEGORIES = [
  "الكل",
  "أكشن و RPG",
  "عالم مفتوح",
  "تصويب FPS",
  "سباقات ومحاكاة",
  "استراتيجية",
  "ألعاب مستقلة",
];
