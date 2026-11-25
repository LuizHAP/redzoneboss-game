# Data Model: The SEO Audit's Leftovers

No table, column, migration or type is added. The feature reads one existing row and derives three
answers from it.

## The game flag (existing)

`feature_flags` row with `key = 'game'`, column `enabled` (boolean). Switched by admins in
`/admin/flags`. Read only through `isGameOpen()` in `packages/website/lib/gameAvailability.ts`.

| State                         | `isGameOpen()`            | Notes                                                                 |
| ----------------------------- | ------------------------- | --------------------------------------------------------------------- |
| Row exists, `enabled: true`   | `true`                    | The game is open to everyone.                                         |
| Row exists, `enabled: false`  | `false`                   | Closed; invited players and admins still play, crawlers do not count. |
| Row missing                   | `false`                   | Same as the proxy and the game button.                                |
| Read fails or times out (2 s) | last answer, else `false` | A slow read never closes an open game; a game never read is closed.   |

Cache: one `{ open, until }` pair per server instance, valid 15 s. Shared by the proxy, the
maintenance page, `mayPlay`, the game button and, after this feature, `robots.txt`. Unchanged.

## Crawl answer (derived, not stored)

`robots.txt` is computed per request from the flag:

| Flag state | `disallow` list  |
| ---------- | ---------------- |
| open       | `/api/`          |
| closed     | `/play`, `/api/` |

Fixed in both: `userAgent: '*'`, `allow: '/'`, `sitemap: <SITE_CONFIG.url>/sitemap.xml`.

## Indexing signal of a `/play` response (derived, not stored)

Every response under `/play` carries both, whatever the flag:

- the head: `<meta name="robots" content="noindex, nofollow">`, from the game layout's `metadata`
  (present on responses that render a page);
- the header: `X-Robots-Tag: noindex, nofollow`, from `next.config.ts` (present on every response:
  pages, redirects, the 503 maintenance rewrite and route handlers).

## Site head (derived, not stored)

The site layout's `metadata` loses `keywords`. Every other key is as before.
