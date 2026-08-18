import { describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({
  createArticle: vi.fn(), updateArticle: vi.fn(), deleteArticle: vi.fn(), getArticleById: vi.fn(), getArticleBySlug: vi.fn(), listAllArticles: vi.fn(), listCategories: vi.fn().mockResolvedValue([]), listTags: vi.fn().mockResolvedValue([]), listPublishedArticles: vi.fn().mockResolvedValue({ rows: [], total: 0 }),
}));
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function context(user: TrpcContext["user"]): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as TrpcContext["res"],
  };
}

const regularUser = {
  id: 2,
  openId: "regular-user",
  email: "reader@example.com",
  name: "Reader",
  loginMethod: "manus",
  role: "user" as const,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastSignedIn: new Date(),
};

describe("news access rules", () => {
  it("rejects regular users from the administration router", async () => {
    const caller = appRouter.createCaller(context(regularUser));
    await expect(caller.admin.articles()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects anonymous comment submissions", async () => {
    const caller = appRouter.createCaller(context(null));
    await expect(caller.news.addComment({ articleId: 1, body: "A thoughtful response" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects anonymous feedback and group creation", async () => {
    const caller = appRouter.createCaller(context(null));
    await expect(caller.news.submitFeedback({ body: "A useful correction for the desk" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(caller.groups.create({ name: "Readers", slug: "readers", description: "A careful room for readers" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("keeps moderation owner-only", async () => {
    const caller = appRouter.createCaller(context(regularUser));
    await expect(caller.admin.feedback()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.admin.moderateGroupComment({ id: 1, approved: true })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("keeps public feed readable without authentication", async () => {
    const caller = appRouter.createCaller(context(null));
    const result = await caller.news.feed({ page: 1, pageSize: 6 });
    expect(result).toHaveProperty("rows");
    expect(result).toHaveProperty("total");
  });
});
