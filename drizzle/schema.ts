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
  parentCommentId: int("parentCommentId"),
  body: text("body").notNull(),
  approved: boolean("approved").notNull().default(false),
  status: varchar("status", { length: 24 }).notNull().default("pending"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  articleIdx: index("comments_article_idx").on(table.articleId, table.createdAt),
  parentIdx: index("comments_parent_idx").on(table.parentCommentId),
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

export const feedback = mysqlTable("feedback", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  articleId: int("articleId"),
  body: text("body").notNull(),
  status: varchar("status", { length: 24 }).notNull().default("pending"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  reviewedAt: timestamp("reviewedAt"),
}, (table) => ({
  statusIdx: index("feedback_status_idx").on(table.status, table.createdAt),
  articleIdx: index("feedback_article_idx").on(table.articleId),
}));

export const interestGroups = mysqlTable("interest_groups", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 140 }).notNull().unique(),
  description: text("description").notNull(),
  createdBy: int("createdBy").notNull(),
  approved: boolean("approved").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  approvedIdx: index("interest_groups_approved_idx").on(table.approved, table.createdAt),
}));

export const groupMembers = mysqlTable("group_members", {
  id: int("id").autoincrement().primaryKey(),
  groupId: int("groupId").notNull(),
  userId: int("userId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  membershipUnique: uniqueIndex("group_members_unique").on(table.groupId, table.userId),
  groupIdx: index("group_members_group_idx").on(table.groupId),
}));

export const groupComments = mysqlTable("group_comments", {
  id: int("id").autoincrement().primaryKey(),
  groupId: int("groupId").notNull(),
  userId: int("userId").notNull(),
  parentCommentId: int("parentCommentId"),
  body: text("body").notNull(),
  approved: boolean("approved").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, (table) => ({
  groupIdx: index("group_comments_group_idx").on(table.groupId, table.createdAt),
  parentIdx: index("group_comments_parent_idx").on(table.parentCommentId),
}));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Article = typeof articles.$inferSelect;
export type InsertArticle = typeof articles.$inferInsert;
export type Comment = typeof comments.$inferSelect;
export type Feedback = typeof feedback.$inferSelect;
export type InterestGroup = typeof interestGroups.$inferSelect;
export type GroupComment = typeof groupComments.$inferSelect;
