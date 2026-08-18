# External source notes

The integration uses official RSS feeds discovered and tested on 2026-08-18:

- Lenta.ru RSS: https://lenta.ru/rss/news
- The Moscow Times RSS: https://www.themoscowtimes.com/rss/news

Both endpoints returned valid RSS XML during the connectivity probe. The website displays only normalized headlines, short summaries when available, source name, publication date, and a link to the original article. It does not republish full article bodies. Source failures are isolated with Promise.allSettled and surfaced as non-blocking source errors.

Preview verification showed external headlines rendering under “Live from trusted sources / External headlines” when the local editorial database has no published articles.
