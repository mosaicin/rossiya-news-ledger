import { and, asc, desc, eq, like, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { articles, comments, InsertArticle, users } from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: typeof users.$inferInsert): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values = { ...user, lastSignedIn: user.lastSignedIn ?? new Date() };
  const updateSet: Record<string, unknown> = { ...values };
  if (user.openId === ENV.ownerOpenId) updateSet.role = "admin";
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

const articleSearch = (query?: string) => {
  if (!query?.trim()) return undefined;
  const term = `%${query.trim()}%`;
  return or(like(articles.title, term), like(articles.summary, term), like(articles.body, term), like(articles.tags, term));
};

export async function listPublishedArticles(input: { query?: string; category?: string; tag?: string; limit: number; offset: number }) {
  const db = await getDb();
  if (!db) return { rows: [], total: 0 };
  const filters = [eq(articles.published, true), articleSearch(input.query)];
  if (input.category && input.category !== "All") filters.push(eq(articles.category, input.category));
  if (input.tag) filters.push(like(articles.tags, `%${input.tag}%`));
  const where = and(...filters.filter(Boolean));
  const [rows, countRows] = await Promise.all([
    db.select().from(articles).where(where).orderBy(desc(articles.publishedAt), desc(articles.createdAt)).limit(input.limit).offset(input.offset),
    db.select({ count: sql<number>`count(*)` }).from(articles).where(where),
  ]);
  return { rows, total: Number(countRows[0]?.count ?? 0) };
}

export async function listTags() {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select({ tags: articles.tags }).from(articles).where(eq(articles.published, true));
  return Array.from(new Set(rows.flatMap((row) => row.tags.split(",").map((tag) => tag.trim()).filter(Boolean)))).sort();
}

export async function listCategories() {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select({ category: articles.category }).from(articles).where(eq(articles.published, true)).groupBy(articles.category).orderBy(asc(articles.category));
  return rows.map((row) => row.category);
}

export async function getArticleBySlug(slug: string, includeDrafts = false) {
  const db = await getDb();
  if (!db) return undefined;
  const conditions = includeDrafts ? eq(articles.slug, slug) : and(eq(articles.slug, slug), eq(articles.published, true));
  const rows = await db.select().from(articles).where(conditions).limit(1);
  return rows[0];
}

export async function listAllArticles() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(articles).orderBy(desc(articles.updatedAt));
}

export async function createArticle(input: InsertArticle) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(articles).values(input);
  return Number(result[0].insertId);
}

export async function updateArticle(id: number, input: Partial<InsertArticle>) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(articles).set(input).where(eq(articles.id, id));
}

export async function deleteArticle(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.delete(articles).where(eq(articles.id, id));
}

export async function getArticleById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(articles).where(eq(articles.id, id)).limit(1);
  return rows[0];
}

export async function listComments(articleId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: comments.id, body: comments.body, createdAt: comments.createdAt, userName: users.name }).from(comments).leftJoin(users, eq(comments.userId, users.id)).where(and(eq(comments.articleId, articleId), eq(comments.approved, true))).orderBy(asc(comments.createdAt));
}

export async function createComment(input: { articleId: number; userId: number; body: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(comments).values(input);
  return Number(result[0].insertId);
}
