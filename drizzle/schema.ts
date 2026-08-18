import { int, mysqlTable, text, timestamp, varchar, boolean, index, uniqueIndex } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: varchar("role", { length: 32 }).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const articles = mysqlTable("articles", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 180 }).notNull().unique(),
  title: varchar("title", { length: 240 }).notNull(),
  summary: text("summary").notNull(),
  body: text("body").notNull(),
  author: varchar("author", { length: 160 }).notNull(),
  source: varchar("source", { length: 200 }),
  category: varchar("category", { length: 80 }).notNull(),
  tags: text("tags").notNull(),
  editorialStatus: varchar("editorialStatus", { length: 32 }).notNull().default("verified"),
  published: boolean("published").notNull().default(false),
  publishedAt: timestamp("publishedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  publishedIdx: index("articles_published_idx").on(table.published, table.publishedAt),
  categoryIdx: index("articles_category_idx").on(table.category),
}));

export const comments = mysqlTable("comments", {
  id: int("id").autoincrement().primaryKey(),
  articleId: int("articleId").notNull(),
  userId: int("userId").notNull(),
  body: text("body").notNull(),
  approved: boolean("approved").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  articleIdx: index("comments_article_idx").on(table.articleId, table.createdAt),
}));

export const articleViews = mysqlTable("articleViews", {
  id: int("id").autoincrement().primaryKey(),
  articleId: int("articleId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  fingerprint: varchar("fingerprint", { length: 120 }),
}, (table) => ({
  articleIdx: index("article_views_article_idx").on(table.articleId, table.createdAt),
  uniqueVisit: uniqueIndex("article_views_unique_visit").on(table.articleId, table.fingerprint),
}));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type InsertArticle = typeof articles.$inferInsert;
export type Comment = typeof comments.$inferSelect;
