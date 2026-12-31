import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  username: text("username").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"), // user | admin
  plan: text("plan").notNull().default("free"), // free | premium
  credits: integer("credits").notNull().default(40),
  avatarColor: text("avatar_color").notNull().default("#7c3aed"),
  bio: text("bio").notNull().default(""),
  banned: boolean("banned").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const sessions = pgTable("sessions", {
  token: text("token").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const games = pgTable(
  "games",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    titleEn: text("title_en").notNull().default(""),
    platform: text("platform").notNull().default("mobile"), // pc | mobile | mix | ai
    category: text("category").notNull().default("عام"),
    developer: text("developer").notNull().default("GameVerse Studios"),
    description: text("description").notNull().default(""),
    coverUrl: text("cover_url").notNull().default(""),
    gallery: jsonb("gallery").$type<string[]>().notNull().default([]),
    videoUrl: text("video_url").notNull().default(""),
    sizeMb: integer("size_mb").notNull().default(0),
    version: text("version").notNull().default("1.0.0"),
    androidVersion: text("android_version").notNull().default(""),
    releaseYear: integer("release_year").notNull().default(2025),
    requirements: jsonb("requirements").$type<Record<string, string>>().notNull().default({}),
    ratingSum: integer("rating_sum").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    downloads: integer("downloads").notNull().default(0),
    downloadUrl: text("download_url").notNull().default(""),
    apkUrl: text("apk_url").notNull().default(""),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    featured: boolean("featured").notNull().default(false),
    isNew: boolean("is_new").notNull().default(false),
    offer: integer("offer").notNull().default(0),
    onlineMode: text("online_mode").notNull().default(""), // offline | online | both
    graphics: text("graphics").notNull().default(""), // 3d | 2d | hd
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("games_slug_idx").on(t.slug)],
);

export const ratings = pgTable(
  "ratings",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    value: integer("value").notNull().default(5),
    comment: text("comment").notNull().default(""),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("ratings_user_game_idx").on(t.userId, t.gameId)],
);

export const favorites = pgTable(
  "favorites",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("favorites_user_game_idx").on(t.userId, t.gameId)],
);

export const downloads = pgTable("downloads", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  gameId: integer("game_id")
    .notNull()
    .references(() => games.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // game | video | music | image
  title: text("title").notNull(),
  prompt: text("prompt").notNull().default(""),
  engine: text("engine").notNull().default("gameverse-local"),
  config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
  code: text("code").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const announcements = pgTable("announcements", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  type: text("type").notNull().default("news"), // offer | update | news
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // plan | credits
  label: text("label").notNull().default(""),
  credits: integer("credits").notNull().default(0),
  amount: integer("amount").notNull().default(0),
  status: text("status").notNull().default("paid"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/** إعدادات النظام القابلة للتعديل من لوحة المدير (تكلفة أدوات AI، تفعيلها، أرصدة الاشتراك) */
export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  aiCosts: jsonb("ai_costs").$type<Record<string, number>>().notNull().default({
    game: 15,
    video: 12,
    music: 8,
    image: 4,
  }),
  toolsEnabled: jsonb("tools_enabled").$type<Record<string, boolean>>().notNull().default({
    game: true,
    video: true,
    music: true,
    image: true,
  }),
  signupCredits: integer("signup_credits").notNull().default(60),
  premiumCredits: integer("premium_credits").notNull().default(500),
  maintenance: boolean("maintenance").notNull().default(false),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type SettingsRow = typeof settings.$inferSelect;

export const creditLogs = pgTable("credit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  delta: integer("delta").notNull(),
  reason: text("reason").notNull().default(""),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type UserRow = typeof users.$inferSelect;
export type GameRow = typeof games.$inferSelect;
export type ProjectRow = typeof projects.$inferSelect;
export type AnnouncementRow = typeof announcements.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
export type CreditLogRow = typeof creditLogs.$inferSelect;
export type RatingRow = typeof ratings.$inferSelect;
