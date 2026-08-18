import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { ENV } from "./_core/env";
import { fetchExternalNews } from "./externalNews";
import {
  createArticle,
  createComment,
  deleteArticle,
  getArticleById,
  getArticleBySlug,
  listAllArticles,
  listCategories,
  listTags,
  listComments,
  listPublishedArticles,
  updateArticle,
} from "./db";

const editorialStatus = z.enum(["verified", "unverified", "opinion"]);
const articleInput = z.object({
  slug: z.string().min(3).max(180),
  title: z.string().min(3).max(240),
  summary: z.string().min(10),
  body: z.string().min(10),
  author: z.string().min(2).max(160),
  source: z.string().max(200).optional().nullable(),
  category: z.string().min(2).max(80),
  tags: z.string().max(500).default(""),
  editorialStatus,
  published: z.boolean().default(false),
});

const ownerProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!ctx.user || ctx.user.openId !== ENV.ownerOpenId) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Owner access required" });
  }
  return next();
});

const normalizeArticleInput = (input: z.infer<typeof articleInput>) => ({
  ...input,
  source: input.source || null,
  publishedAt: input.published ? new Date() : null,
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  news: router({
    feed: publicProcedure.input(z.object({ query: z.string().optional(), category: z.string().optional(), tag: z.string().optional(), page: z.number().int().min(1).default(1), pageSize: z.number().int().min(1).max(24).default(8) }).optional()).query(({ input }) => {
      const value = input ?? { page: 1, pageSize: 8 };
      return listPublishedArticles({ ...value, limit: value.pageSize, offset: (value.page - 1) * value.pageSize });
    }),
    categories: publicProcedure.query(() => listCategories()),
    tags: publicProcedure.query(() => listTags()),
    externalFeed: publicProcedure.input(z.object({ query: z.string().optional(), limit: z.number().int().min(1).max(30).default(12) })).query(({ input }) => fetchExternalNews(input)),
    article: publicProcedure.input(z.object({ slug: z.string() })).query(({ input }) => getArticleBySlug(input.slug)),
    comments: publicProcedure.input(z.object({ articleId: z.number().int() })).query(({ input }) => listComments(input.articleId)),
    addComment: protectedProcedure.input(z.object({ articleId: z.number().int(), body: z.string().trim().min(2).max(2000) })).mutation(async ({ input, ctx }) => {
      const article = await getArticleById(input.articleId);
      if (!article?.published) throw new TRPCError({ code: "NOT_FOUND", message: "Article not found" });
      await createComment({ articleId: input.articleId, userId: ctx.user.id, body: input.body });
      return { success: true } as const;
    }),
  }),
  admin: router({
    articles: ownerProcedure.query(() => listAllArticles()),
    createArticle: ownerProcedure.input(articleInput).mutation(({ input }) => createArticle(normalizeArticleInput(input))),
    updateArticle: ownerProcedure.input(articleInput.extend({ id: z.number().int() })).mutation(({ input }) => {
      const { id, ...rest } = input;
      return updateArticle(id, normalizeArticleInput(rest));
    }),
    deleteArticle: ownerProcedure.input(z.object({ id: z.number().int() })).mutation(({ input }) => deleteArticle(input.id)),
  }),
});

export type AppRouter = typeof appRouter;
