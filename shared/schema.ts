import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Quote schema
export const quotes = pgTable("quotes", {
  id: serial("id").primaryKey(),
  text: text("text").notNull(),
  author: text("author").notNull(),
  category: text("category").notNull(),
  isPopular: boolean("is_popular").default(false).notNull(),
});

export const insertQuoteSchema = createInsertSchema(quotes).omit({
  id: true,
});

// Audio schema
export const audios = pgTable("audios", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  fileUrl: text("file_url").notNull(),
  duration: integer("duration").notNull(), // in seconds
  category: text("category").notNull(),
  isPopular: boolean("is_popular").default(false).notNull(),
});

export const insertAudioSchema = createInsertSchema(audios).omit({
  id: true,
});

// User preferences schema
export const userPreferences = pgTable("user_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  dailyQuotes: boolean("daily_quotes").default(true).notNull(),
  notificationTime: text("notification_time").default("09:00").notNull(),
  offlineAccess: boolean("offline_access").default(true).notNull(),
  autoPlayAudio: boolean("auto_play_audio").default(false).notNull(),
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
});

export const insertUserPreferencesSchema = createInsertSchema(userPreferences).omit({
  id: true,
  lastUpdated: true,
});

// Favorites schemas
export const quotesFavorites = pgTable("quotes_favorites", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  quoteId: integer("quote_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const audiosFavorites = pgTable("audios_favorites", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  audioId: integer("audio_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Export types
export type Quote = typeof quotes.$inferSelect;
export type InsertQuote = z.infer<typeof insertQuoteSchema>;

export type Audio = typeof audios.$inferSelect;
export type InsertAudio = z.infer<typeof insertAudioSchema>;

export type UserPreferences = typeof userPreferences.$inferSelect;
export type InsertUserPreferences = z.infer<typeof insertUserPreferencesSchema>;

export type QuoteFavorite = typeof quotesFavorites.$inferSelect;
export type AudioFavorite = typeof audiosFavorites.$inferSelect;
