import { XMLParser } from "fast-xml-parser";

export type ExternalNewsItem = {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string | null;
  category: string;
};

type FeedSource = { name: string; url: string; category: string };

const SOURCES: FeedSource[] = [
  { name: "Lenta.ru", url: "https://lenta.ru/rss/news", category: "Russia" },
  { name: "The Moscow Times", url: "https://www.themoscowtimes.com/rss/news", category: "Russia" },
];

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });

function asArray<T>(value: T | T[] | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function cleanText(value: unknown) {
  return String(value ?? "").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function parseDate(value: unknown) {
  const parsed = value ? new Date(String(value)) : null;
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : null;
}

async function fetchSource(source: FeedSource): Promise<ExternalNewsItem[]> {
  const response = await fetch(source.url, { headers: { "user-agent": "LentaRussia/1.0 news-reader" }, signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`${source.name} returned HTTP ${response.status}`);
  const xml = await response.text();
  const parsed = parser.parse(xml);
  const channel = parsed?.rss?.channel ?? parsed?.feed;
  const rawItems = asArray(channel?.item ?? channel?.entry);
  return rawItems.map((item: any, index) => {
    const link = typeof item.link === "string" ? item.link : item.link?.["@_href"] ?? item.guid?.["#text"] ?? item.guid ?? "";
    return {
      id: `${source.name}-${index}-${link}`,
      title: cleanText(item.title),
      summary: cleanText(item.description ?? item.summary ?? item["content:encoded"]),
      source: source.name,
      url: String(link),
      publishedAt: parseDate(item.pubDate ?? item.published ?? item.updated),
      category: source.category,
    };
  }).filter((item) => item.title && item.url);
}

export async function fetchExternalNews(input: { query?: string; limit: number }) {
  const results = await Promise.allSettled(SOURCES.map(fetchSource));
  const errors = results.filter((result): result is PromiseRejectedResult => result.status === "rejected").map((result) => String(result.reason?.message ?? result.reason));
  const items = results.flatMap((result) => result.status === "fulfilled" ? result.value : []).sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  const normalizedQuery = input.query?.trim().toLowerCase();
  const filtered = normalizedQuery ? items.filter((item) => `${item.title} ${item.summary} ${item.source}`.toLowerCase().includes(normalizedQuery)) : items;
  const deduped = Array.from(new Map(filtered.map((item) => [item.url, item])).values()).slice(0, input.limit);
  return { items: deduped, sources: SOURCES.map((source) => source.name), errors };
}
