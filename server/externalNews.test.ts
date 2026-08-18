import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchExternalNews } from "./externalNews";

describe("external RSS news", () => {
  afterEach(() => vi.restoreAllMocks());

  it("normalizes RSS items into source-attributed headline cards", async () => {
    const xml = `<?xml version="1.0"?><rss><channel><item><title><![CDATA[Test headline]]></title><description><![CDATA[Short summary]]></description><link>https://example.com/story</link><pubDate>Tue, 18 Aug 2026 10:00:00 GMT</pubDate></item></channel></rss>`;
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(xml, { status: 200, headers: { "content-type": "application/xml" } })));
    const result = await fetchExternalNews({ limit: 5 });
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.items[0]).toMatchObject({ title: "Test headline", summary: "Short summary", url: "https://example.com/story" });
    expect(result.items[0]?.source).toBe("Lenta.ru");
  });

  it("keeps one source available when another source fails", async () => {
    const xml = `<?xml version="1.0"?><rss><channel><item><title>Fallback headline</title><link>https://example.com/fallback</link></item></channel></rss>`;
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(xml, { status: 200 }))
      .mockRejectedValueOnce(new Error("source unavailable"));
    vi.stubGlobal("fetch", fetchMock);
    const result = await fetchExternalNews({ limit: 5 });
    expect(result.items).toHaveLength(1);
    expect(result.errors).toHaveLength(1);
    expect(result.items[0]?.title).toBe("Fallback headline");
  });
});
