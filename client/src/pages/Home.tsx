import { FormEvent, useMemo, useRef, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { ArrowRight, Check, ChevronLeft, ChevronRight, LogIn, LogOut, Menu, PenLine, Search, ShieldCheck, Tag, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { startLogin } from "@/const";

const categories = ["All", "Politics", "Society", "Culture", "Regional"];
const statusCopy: Record<string, string> = { verified: "Verified reporting", unverified: "Unverified / developing", opinion: "Opinion" };
type EditorialStatus = "verified" | "unverified" | "opinion";
type ArticleForm = { slug: string; title: string; summary: string; body: string; author: string; source: string; category: string; tags: string; editorialStatus: EditorialStatus; published: boolean };

function formatDate(value?: string | Date | null) {
  if (!value) return "Date pending";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

function StatusPill({ status }: { status: string }) {
  if (status === "verified") return null;
  return <span className={`status-pill ${status}`}>{statusCopy[status] ?? "Editorial note"}</span>;
}

function Header({ onAdmin }: { onAdmin: () => void }) {
  const { user, isAuthenticated, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const isOwner = user?.role === "admin";
  return <header className="site-header">
    <div className="header-inner">
      <Link href="/" className="brand"><span className="brand-mark">L</span><span><strong>Lenta</strong><em>Russia</em></span></Link>
      <nav className={open ? "main-nav open" : "main-nav"}>
        <Link href="/" onClick={() => setOpen(false)}>Latest</Link>
        <a href="#categories" onClick={() => setOpen(false)}>Sections</a>
        {isOwner && <button className="nav-button" onClick={onAdmin}><ShieldCheck size={15} /> Desk</button>}
      </nav>
      <div className="header-actions">
        {isAuthenticated ? <button className="icon-button" title="Sign out" onClick={() => logout()}><LogOut size={17} /></button> : <button className="login-button" onClick={() => startLogin()}><LogIn size={16} /> Sign in</button>}
        <button className="menu-button" onClick={() => setOpen(!open)} aria-label="Menu"><Menu size={20} /></button>
      </div>
    </div>
  </header>;
}

function Footer() { return <footer className="site-footer"><div><span className="footer-kicker">Independent editorial desk</span><p className="footer-brand">Lenta Russia</p></div><div className="footer-note">Read carefully. Question clearly.<br />Every article carries its editorial status.</div><div className="footer-year">© {new Date().getFullYear()}</div></footer>; }

function Feed({ onAdmin }: { onAdmin: () => void }) {
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [tag, setTag] = useState("");
  const [page, setPage] = useState(1);
  const { user } = useAuth();
  const feedInput = useMemo(() => ({ query: activeQuery || undefined, category: category === "All" ? undefined : category, tag: tag || undefined, page, pageSize: 6 }), [activeQuery, category, tag, page]);
  const { data, isLoading, error: feedError, refetch: refetchFeed } = trpc.news.feed.useQuery(feedInput);
  const { data: external, isLoading: externalLoading, error: externalError } = trpc.news.externalFeed.useQuery({ query: activeQuery || undefined, limit: 12 });
  const { data: dbCategories } = trpc.news.categories.useQuery();
  const { data: dbTags } = trpc.news.tags.useQuery();
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 6));
  const submit = (event: FormEvent) => { event.preventDefault(); setPage(1); setActiveQuery(query.trim()); };
  const available = dbCategories?.length ? ["All", ...dbCategories] : categories;
  const tags = dbTags ?? [];
  const externalItems = external?.items ?? [];
  return <>
    <section className="hero"><div className="hero-grid"><div><p className="eyebrow">Independent news · Russia</p><h1>A clear view of a changing country.</h1><p className="hero-copy">A considered daily reading list for politics, society, culture, and the regions — with context before volume.</p><form className="search-form" onSubmit={submit}><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the desk" aria-label="Search articles" /><button type="submit">Search</button></form></div><div className="hero-aside"><span className="aside-number">01</span><p>News is a record of what happened. Editing is the discipline of saying what we know — and what we do not.</p><span className="aside-line" /></div></div></section>
    <section className="feed-section" id="categories"><div className="section-heading"><div><p className="eyebrow">The desk</p><h2>Latest dispatches</h2></div><div className="category-row">{available.map((item) => <button key={item} className={category === item ? "category active" : "category"} onClick={() => { setCategory(item); setPage(1); }}>{item}</button>)}</div></div>{tags.length > 0 && <div className="tag-filter"><span>Tags</span>{tags.map((item) => <button key={item} className={tag === item ? "tag-filter-button active" : "tag-filter-button"} onClick={() => { setTag(tag === item ? "" : item); setPage(1); }}>#{item}</button>)}</div>}
      {isLoading || externalLoading ? <div className="empty-state"><span className="loading-dot" />Loading the latest dispatches</div> : feedError || externalError ? <div className="empty-state error-state"><h3>The desk is temporarily unavailable.</h3><p>{feedError?.message || externalError?.message || "The news feed could not be loaded."}</p><button onClick={() => refetchFeed()}>Try again</button></div> : data?.rows?.length ? <div className="article-grid">{data.rows.map((article, index) => <article className={index === 0 ? "article-card featured" : "article-card"} key={article.id}><div className="card-top"><span className="article-index">{String((page - 1) * 6 + index + 1).padStart(2, "0")}</span><StatusPill status={article.editorialStatus} /></div><div><p className="card-category">{article.category}</p><h3><Link href={`/article/${article.slug}`}>{article.title}</Link></h3><p className="card-summary">{article.summary}</p></div><div className="card-bottom"><span>{formatDate(article.publishedAt)} · {article.author}{article.source ? ` · ${article.source}` : ""}<small className="card-tags">{article.tags.split(",").filter(Boolean).slice(0, 3).map((tag) => <span key={tag}>#{tag.trim()}</span>)}</small></span><Link className="read-link" href={`/article/${article.slug}`}>Read <ArrowRight size={15} /></Link></div></article>)}</div> : externalItems.length ? <div className="external-grid"><div className="external-heading"><div><p className="eyebrow">Live from trusted sources</p><h3>External headlines</h3></div><span>Titles, summaries and links only · refresh for latest</span></div>{externalItems.map((item) => <article className="external-card" key={item.id}><div className="external-card-meta"><span>{item.source}</span><span>{formatDate(item.publishedAt)}</span></div><h4><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a></h4><p>{item.summary || "Open the original article for the full report."}</p><a className="external-link" href={item.url} target="_blank" rel="noreferrer">Open original <ArrowRight size={14} /></a></article>)}</div> : <div className="empty-state"><h3>No published dispatches yet.</h3><p>The public feed is working, but the desk has not published its first article or loaded an external source.</p>{user?.role === "admin" ? <button onClick={onAdmin}>Open the editorial desk</button> : <button onClick={() => { setQuery(""); setActiveQuery(""); setCategory("All"); setTag(""); }}>Reset filters</button>}</div>}
      {!!data?.total && <div className="pagination"><span>Page {page} of {totalPages}</span><div><button disabled={page === 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft size={18} /></button><button disabled={page === totalPages} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight size={18} /></button></div></div>}
    </section>
  </>;
}

function ArticlePage({ slug, onAdmin }: { slug: string; onAdmin: () => void }) {
  const { data: article, isLoading } = trpc.news.article.useQuery({ slug });
  const { data: comments, refetch } = trpc.news.comments.useQuery({ articleId: article?.id ?? 0 }, { enabled: !!article?.id });
  const { user, isAuthenticated } = useAuth();
  const [body, setBody] = useState("");
  const addComment = trpc.news.addComment.useMutation({ onSuccess: async () => { setBody(""); await refetch(); } });
  if (isLoading) return <div className="page-state">Loading article…</div>;
  if (!article) return <div className="page-state"><h1>Article not found</h1><Link href="/">Back to the desk</Link></div>;
  return <main className="article-page"><Link href="/" className="back-link">← Back to latest</Link><div className="article-header"><p className="eyebrow">{article.category} · {formatDate(article.publishedAt)}</p><StatusPill status={article.editorialStatus} /><h1>{article.title}</h1><p className="article-summary">{article.summary}</p><div className="article-meta"><span>By <strong>{article.author}</strong></span>{article.source && <span>Source: {article.source}</span>}<span>{article.tags.split(",").filter(Boolean).map((tag) => <span className="tag" key={tag}><Tag size={12} />{tag.trim()}</span>)}</span></div></div><div className="article-layout"><article className="article-body" dangerouslySetInnerHTML={{ __html: article.body }} /><aside className="editorial-note"><span className="eyebrow">Editorial note</span><p>{statusCopy[article.editorialStatus] === "Verified reporting" ? "This piece is presented as verified reporting based on the information available to the desk." : "This piece is clearly marked because some claims are unverified or represent an opinion. Read it as context, not as settled fact."}</p></aside></div><section className="comments-section"><div className="comments-heading"><div><p className="eyebrow">Reader room</p><h2>{comments?.length ?? 0} comments</h2></div><span className="comment-rule" /></div>{isAuthenticated ? <form onSubmit={(e) => { e.preventDefault(); if (article.id) addComment.mutate({ articleId: article.id, body }); }} className="comment-form"><Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder={`Add a considered response, ${user?.name ?? "reader"}…`} /><Button disabled={addComment.isPending || body.trim().length < 2}>Post comment</Button></form> : <div className="login-prompt"><p>Sign in to join the conversation.</p><Button onClick={() => startLogin()}>Sign in to comment</Button></div>}{comments?.length ? <div className="comments-list">{comments.map((comment) => <div className="comment" key={comment.id}><div><strong>{comment.userName ?? "Reader"}</strong><span>{formatDate(comment.createdAt)}</span></div><p>{comment.body}</p></div>)}</div> : <p className="quiet">No comments yet. Start the conversation with care.</p>}</section></main>;
}

function RichEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) { const ref = useRef<HTMLDivElement>(null); return <div className="rich-editor"><div className="editor-toolbar"><button type="button" onClick={() => document.execCommand("bold")}><strong>B</strong></button><button type="button" onClick={() => document.execCommand("italic")}><em>I</em></button><button type="button" onClick={() => document.execCommand("formatBlock", false, "blockquote")}>“</button></div><div ref={ref} className="editor-surface" contentEditable suppressContentEditableWarning onInput={() => onChange(ref.current?.innerHTML ?? "")} dangerouslySetInnerHTML={{ __html: value }} /></div>; }

function AdminPanel({ close }: { close: () => void }) {
  const { user } = useAuth();
  const { data: articles, refetch } = trpc.admin.articles.useQuery(undefined, { enabled: user?.role === "admin" });
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<ArticleForm>({ slug: "", title: "", summary: "", body: "<p>Write the article here…</p>", author: user?.name ?? "Editorial desk", source: "", category: "Society", tags: "", editorialStatus: "verified", published: false });
  const reset = () => { setEditing(null); setForm({ slug: "", title: "", summary: "", body: "<p>Write the article here…</p>", author: user?.name ?? "Editorial desk", source: "", category: "Society", tags: "", editorialStatus: "verified", published: false }); };
  const create = trpc.admin.createArticle.useMutation({ onSuccess: async () => { reset(); await refetch(); } });
  const update = trpc.admin.updateArticle.useMutation({ onSuccess: async () => { reset(); await refetch(); } });
  const remove = trpc.admin.deleteArticle.useMutation({ onSuccess: () => refetch() });
  const setField = (key: string, value: any) => setForm((current) => ({ ...current, [key]: value }));
  const submit = (e: FormEvent) => { e.preventDefault(); if (editing) update.mutate({ ...form, id: editing.id }); else create.mutate(form); };
  const edit = (article: any) => { setEditing(article); setForm({ slug: article.slug, title: article.title, summary: article.summary, body: article.body, author: article.author, source: article.source ?? "", category: article.category, tags: article.tags ?? "", editorialStatus: article.editorialStatus as EditorialStatus, published: article.published }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  if (user?.role !== "admin") return <div className="page-state"><ShieldCheck size={30} /><h1>Owner access only</h1><p>This desk is restricted to the project owner.</p></div>;
  return <main className="admin-page"><div className="admin-head"><div><p className="eyebrow">Private workspace</p><h1>Editorial desk</h1><p>Draft, label, and publish with a clear record of what is known.</p></div><button className="icon-button" onClick={close}><X size={20} /></button></div><div className="admin-layout"><form className="editor-form" onSubmit={submit}><div className="form-header"><span>{editing ? "Edit dispatch" : "New dispatch"}</span>{editing && <button type="button" className="text-button" onClick={reset}>New article</button>}</div><Input value={form.title} onChange={(e) => setField("title", e.target.value)} placeholder="Headline" required /><Input value={form.slug} onChange={(e) => setField("slug", e.target.value)} placeholder="slug-for-url" required /><Textarea value={form.summary} onChange={(e) => setField("summary", e.target.value)} placeholder="Short summary" required /><div className="form-row"><Input value={form.author} onChange={(e) => setField("author", e.target.value)} placeholder="Author" required /><Input value={form.source} onChange={(e) => setField("source", e.target.value)} placeholder="Source (optional)" /></div><div className="form-row"><select value={form.category} onChange={(e) => setField("category", e.target.value)}>{categories.slice(1).map((item) => <option key={item}>{item}</option>)}</select><Input value={form.tags} onChange={(e) => setField("tags", e.target.value)} placeholder="Tags, comma separated" /></div><RichEditor value={form.body} onChange={(value) => setField("body", value)} /><div className="editor-controls"><select value={form.editorialStatus} onChange={(e) => setField("editorialStatus", e.target.value)}><option value="verified">Verified reporting</option><option value="unverified">Unverified / developing</option><option value="opinion">Opinion</option></select><label className="publish-toggle"><input type="checkbox" checked={form.published} onChange={(e) => setField("published", e.target.checked)} /> Publish immediately</label></div><Button type="submit" disabled={create.isPending || update.isPending}><PenLine size={16} />{editing ? "Save changes" : "Create dispatch"}</Button></form><aside className="admin-list"><div className="form-header"><span>All dispatches</span><span className="muted">{articles?.length ?? 0}</span></div>{articles?.map((article) => <div className="admin-item" key={article.id}><div><span className="card-category">{article.category} · {article.published ? "Published" : "Draft"}</span><strong>{article.title}</strong><small>{statusCopy[article.editorialStatus]}</small></div><div className="admin-item-actions"><button onClick={() => edit(article)}><PenLine size={15} /></button><button onClick={() => remove.mutate({ id: article.id })}><Trash2 size={15} /></button></div></div>)}</aside></div></main>;
}

export default function Home() {
  const [location, setLocation] = useLocation();
  const [articleRoute, articleParams] = useRoute("/article/:slug");
  const [adminOpen, setAdminOpen] = useState(false);
  const showAdmin = adminOpen || location === "/admin";
  return <div className="app-shell"><Header onAdmin={() => { setAdminOpen(true); setLocation("/admin"); }} />{showAdmin ? <AdminPanel close={() => { setAdminOpen(false); setLocation("/"); }} /> : articleRoute && articleParams ? <ArticlePage slug={articleParams.slug} onAdmin={() => setAdminOpen(true)} /> : <Feed onAdmin={() => setAdminOpen(true)} />}<Footer /></div>;
}
