import { beforeEach, describe, expect, it, vi } from "vitest";

const dbMocks = vi.hoisted(() => ({
  createArticle: vi.fn().mockResolvedValue(42),
  updateArticle: vi.fn().mockResolvedValue(undefined),
  deleteArticle: vi.fn().mockResolvedValue(undefined),
  getArticleById: vi.fn().mockResolvedValue({ id: 7, published: true }),
  createComment: vi.fn().mockResolvedValue(9),
  listComments: vi.fn().mockResolvedValue([{ id: 9, body: "A considered response", userName: "Reader", createdAt: new Date() }]),
  listAllArticles: vi.fn().mockResolvedValue([]),
  listCategories: vi.fn().mockResolvedValue([]),
  listTags: vi.fn().mockResolvedValue([]),
  listPublishedArticles: vi.fn().mockResolvedValue({ rows: [], total: 0 }),
  getArticleBySlug: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("./db", () => dbMocks);

import { ENV } from "./_core/env";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function context(user: TrpcContext["user"]): TrpcContext {
  return { user, req: { protocol: "https", headers: {} } as TrpcContext["req"], res: { clearCookie: () => undefined } as TrpcContext["res"] };
}

const owner = { id: 1, openId: ENV.ownerOpenId, email: "owner@example.com", name: "Owner", loginMethod: "manus", role: "admin" as const, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() };
const reader = { id: 2, openId: "reader", email: "reader@example.com", name: "Reader", loginMethod: "manus", role: "user" as const, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() };

const articlePayload = { slug: "first-dispatch", title: "First dispatch", summary: "A concise editorial summary.", body: "<p>Article body.</p>", author: "Editorial desk", source: "Desk", category: "Society", tags: "context, desk", editorialStatus: "verified" as const, published: true };

describe("news behavior", () => {
  beforeEach(() => vi.clearAllMocks());

  it("allows the owner to create, edit, publish, and delete articles", async () => {
    const caller = appRouter.createCaller(context(owner));
    await expect(caller.admin.createArticle(articlePayload)).resolves.toBe(42);
    await expect(caller.admin.updateArticle({ ...articlePayload, id: 42, published: false })).resolves.toBeUndefined();
    await expect(caller.admin.deleteArticle({ id: 42 })).resolves.toBeUndefined();
    expect(dbMocks.createArticle).toHaveBeenCalled();
    expect(dbMocks.updateArticle).toHaveBeenCalledWith(42, expect.objectContaining({ published: false }));
    expect(dbMocks.deleteArticle).toHaveBeenCalledWith(42);
  });

  it("allows an authenticated reader to submit and then read a comment", async () => {
    const caller = appRouter.createCaller(context(reader));
    await expect(caller.news.addComment({ articleId: 7, body: "A considered response" })).resolves.toEqual({ success: true });
    const comments = await caller.news.comments({ articleId: 7 });
    expect(comments[0]?.body).toBe("A considered response");
    expect(dbMocks.createComment).toHaveBeenCalledWith({ articleId: 7, userId: 2, body: "A considered response" });
  });
});
