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
import {
  approveGroupComment,
  createArticleComment,
  createFeedback,
  createGroup,
  createGroupComment,
  getGroupById,
  isGroupMember,
  joinGroup,
  listArticleComments,
  listArticleModeration,
  listFeedback,
  listMyArticleComments,
  listGroupComments,
  listGroupModeration,
  listGroups,
  listPendingGroups,
  moderateArticleComment,
  moderateGroup,
  updateFeedbackStatus,
} from "./communicationDb";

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
    comments: publicProcedure.input(z.object({ articleId: z.number().int() })).query(({ input }) => listArticleComments(input.articleId)),
    myComments: protectedProcedure.input(z.object({ articleId: z.number().int() })).query(({ input, ctx }) => listMyArticleComments(input.articleId, ctx.user.id)),
    addComment: protectedProcedure.input(z.object({ articleId: z.number().int(), parentCommentId: z.number().int().optional(), body: z.string().trim().min(2).max(2000) })).mutation(async ({ input, ctx }) => {
      const article = await getArticleById(input.articleId);
      if (!article?.published) throw new TRPCError({ code: "NOT_FOUND", message: "Article not found" });
      await createArticleComment({ ...input, userId: ctx.user.id });
      return { success: true } as const;
    }),
    submitFeedback: protectedProcedure.input(z.object({ articleId: z.number().int().optional(), body: z.string().trim().min(10).max(3000) })).mutation(({ input, ctx }) => createFeedback({ ...input, userId: ctx.user.id })),
  }),
  groups: router({
    list: publicProcedure.query(() => listGroups()),
    comments: publicProcedure.input(z.object({ groupId: z.number().int() })).query(({ input }) => listGroupComments(input.groupId)),
    create: protectedProcedure.input(z.object({ name: z.string().trim().min(3).max(120), slug: z.string().trim().min(3).max(140).regex(/^[a-z0-9-]+$/), description: z.string().trim().min(10).max(1000) })).mutation(({ input, ctx }) => createGroup({ ...input, createdBy: ctx.user.id })),
    join: protectedProcedure.input(z.object({ groupId: z.number().int() })).mutation(async ({ input, ctx }) => { if (!(await getGroupById(input.groupId))) throw new TRPCError({ code: "NOT_FOUND", message: "Group not found" }); await joinGroup(input.groupId, ctx.user.id); return { success: true } as const; }),
    addComment: protectedProcedure.input(z.object({ groupId: z.number().int(), parentCommentId: z.number().int().optional(), body: z.string().trim().min(2).max(2000) })).mutation(async ({ input, ctx }) => { if (!(await getGroupById(input.groupId))) throw new TRPCError({ code: "NOT_FOUND", message: "Group not found" }); if (!(await isGroupMember(input.groupId, ctx.user.id))) throw new TRPCError({ code: "FORBIDDEN", message: "Join the group before commenting" }); await createGroupComment({ ...input, userId: ctx.user.id }); return { success: true } as const; }),
  }),
  admin: router({
    articles: ownerProcedure.query(() => listAllArticles()),
    createArticle: ownerProcedure.input(articleInput).mutation(({ input }) => createArticle(normalizeArticleInput(input))),
    updateArticle: ownerProcedure.input(articleInput.extend({ id: z.number().int() })).mutation(({ input }) => {
      const { id, ...rest } = input;
      return updateArticle(id, normalizeArticleInput(rest));
    }),
    deleteArticle: ownerProcedure.input(z.object({ id: z.number().int() })).mutation(({ input }) => deleteArticle(input.id)),
    feedback: ownerProcedure.query(() => listFeedback()),
    articleComments: ownerProcedure.query(() => listArticleModeration()),
    moderateArticleComment: ownerProcedure.input(z.object({ id: z.number().int(), approved: z.boolean() })).mutation(({ input }) => moderateArticleComment(input.id, input.approved)),
    moderateFeedback: ownerProcedure.input(z.object({ id: z.number().int(), status: z.enum(["pending", "approved", "rejected"]) })).mutation(({ input }) => updateFeedbackStatus(input.id, input.status)),
    pendingGroups: ownerProcedure.query(() => listPendingGroups()),
    groupComments: ownerProcedure.query(() => listGroupModeration()),
    moderateGroupComment: ownerProcedure.input(z.object({ id: z.number().int(), approved: z.boolean() })).mutation(({ input }) => approveGroupComment(input.id, input.approved)),
    moderateGroup: ownerProcedure.input(z.object({ id: z.number().int(), approved: z.boolean() })).mutation(({ input }) => moderateGroup(input.id, input.approved)),
  }),
});

export type AppRouter = typeof appRouter;
