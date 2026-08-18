import { and, asc, desc, eq } from "drizzle-orm";
import { feedback, groupComments, groupMembers, interestGroups, comments, users } from "../drizzle/schema";
import { getDb } from "./db";

export async function createFeedback(input: { userId: number; articleId?: number; body: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(feedback).values({ ...input, articleId: input.articleId ?? null, status: "pending" });
  return Number(result[0].insertId);
}

export async function listFeedback() {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: feedback.id, body: feedback.body, articleId: feedback.articleId, status: feedback.status, createdAt: feedback.createdAt, userName: users.name }).from(feedback).leftJoin(users, eq(feedback.userId, users.id)).orderBy(desc(feedback.createdAt));
}

export async function updateFeedbackStatus(id: number, status: "pending" | "approved" | "rejected") {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(feedback).set({ status, reviewedAt: new Date() }).where(eq(feedback.id, id));
}

export async function listArticleComments(articleId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: comments.id, body: comments.body, parentCommentId: comments.parentCommentId, createdAt: comments.createdAt, userName: users.name }).from(comments).leftJoin(users, eq(comments.userId, users.id)).where(and(eq(comments.articleId, articleId), eq(comments.status, "approved"))).orderBy(asc(comments.createdAt));
}

export async function listArticleModeration() {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: comments.id, articleId: comments.articleId, body: comments.body, parentCommentId: comments.parentCommentId, createdAt: comments.createdAt, userName: users.name }).from(comments).leftJoin(users, eq(comments.userId, users.id)).where(eq(comments.status, "pending")).orderBy(asc(comments.createdAt));
}

export async function moderateArticleComment(id: number, approved: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(comments).set({ approved, status: approved ? "approved" : "rejected" }).where(eq(comments.id, id));
}

export async function listMyArticleComments(articleId: number, userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: comments.id, body: comments.body, parentCommentId: comments.parentCommentId, status: comments.status, createdAt: comments.createdAt }).from(comments).where(and(eq(comments.articleId, articleId), eq(comments.userId, userId))).orderBy(desc(comments.createdAt));
}

export async function createArticleComment(input: { articleId: number; userId: number; parentCommentId?: number; body: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (input.parentCommentId) {
    const parent = await db.select({ id: comments.id, articleId: comments.articleId, parentCommentId: comments.parentCommentId }).from(comments).where(eq(comments.id, input.parentCommentId)).limit(1);
    if (!parent[0] || parent[0].articleId !== input.articleId || parent[0].parentCommentId !== null) throw new Error("Replies can only be one level deep");
  }
  const result = await db.insert(comments).values({ articleId: input.articleId, userId: input.userId, parentCommentId: input.parentCommentId ?? null, body: input.body, approved: false, status: "pending" });
  return Number(result[0].insertId);
}

export async function listGroups() {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: interestGroups.id, name: interestGroups.name, slug: interestGroups.slug, description: interestGroups.description, createdAt: interestGroups.createdAt, creatorName: users.name }).from(interestGroups).leftJoin(users, eq(interestGroups.createdBy, users.id)).where(eq(interestGroups.approved, true)).orderBy(desc(interestGroups.createdAt));
}

export async function createGroup(input: { name: string; slug: string; description: string; createdBy: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const result = await db.insert(interestGroups).values({ ...input, approved: false });
  const groupId = Number(result[0].insertId);
  await db.insert(groupMembers).values({ groupId, userId: input.createdBy });
  return groupId;
}

export async function getGroupById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(interestGroups).where(and(eq(interestGroups.id, id), eq(interestGroups.approved, true))).limit(1);
  return rows[0];
}

export async function joinGroup(groupId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.insert(groupMembers).values({ groupId, userId }).onDuplicateKeyUpdate({ set: { userId } });
}

export async function isGroupMember(groupId: number, userId: number) {
  const db = await getDb();
  if (!db) return false;
  const rows = await db.select({ id: groupMembers.id }).from(groupMembers).where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId))).limit(1);
  return Boolean(rows[0]);
}

export async function listGroupComments(groupId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: groupComments.id, body: groupComments.body, parentCommentId: groupComments.parentCommentId, createdAt: groupComments.createdAt, userName: users.name }).from(groupComments).leftJoin(users, eq(groupComments.userId, users.id)).where(and(eq(groupComments.groupId, groupId), eq(groupComments.approved, true))).orderBy(asc(groupComments.createdAt));
}

export async function createGroupComment(input: { groupId: number; userId: number; parentCommentId?: number; body: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  if (input.parentCommentId) {
    const parent = await db.select({ id: groupComments.id, groupId: groupComments.groupId, parentCommentId: groupComments.parentCommentId }).from(groupComments).where(eq(groupComments.id, input.parentCommentId)).limit(1);
    if (!parent[0] || parent[0].groupId !== input.groupId || parent[0].parentCommentId !== null) throw new Error("Replies can only be one level deep");
  }
  const result = await db.insert(groupComments).values({ groupId: input.groupId, userId: input.userId, parentCommentId: input.parentCommentId ?? null, body: input.body, approved: false });
  return Number(result[0].insertId);
}

export async function listPendingGroups() {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: interestGroups.id, name: interestGroups.name, slug: interestGroups.slug, description: interestGroups.description, createdAt: interestGroups.createdAt, creatorName: users.name }).from(interestGroups).leftJoin(users, eq(interestGroups.createdBy, users.id)).where(eq(interestGroups.approved, false)).orderBy(asc(interestGroups.createdAt));
}

export async function listGroupModeration() {
  const db = await getDb();
  if (!db) return [];
  return db.select({ id: groupComments.id, groupId: groupComments.groupId, body: groupComments.body, createdAt: groupComments.createdAt, userName: users.name }).from(groupComments).leftJoin(users, eq(groupComments.userId, users.id)).where(eq(groupComments.approved, false)).orderBy(asc(groupComments.createdAt));
}

export async function approveGroupComment(id: number, approved: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(groupComments).set({ approved }).where(eq(groupComments.id, id));
}

export async function moderateGroup(id: number, approved: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  await db.update(interestGroups).set({ approved }).where(eq(interestGroups.id, id));
}
