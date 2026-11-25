# Contract: `/robots.txt`

Served by `packages/website/app/robots.ts` on every request (a dynamic route, not prerendered). The
rules follow the `game` flag, read through `isGameOpen()` (15 s cache per instance, closed when never
read).

## Flag on

```text
User-Agent: *
Allow: /
Disallow: /api/

Sitemap: https://redzoneboss.com/sitemap.xml
```

## Flag off (also: row missing, or unreadable with no earlier answer)

```text
User-Agent: *
Allow: /
Disallow: /play
Disallow: /api/

Sitemap: https://redzoneboss.com/sitemap.xml
```

This is today's file, unchanged.

## Rules

- Status 200, `content-type: text/plain`.
- The sitemap URL comes from `SITE_CONFIG.url`; in tests it is `https://redzoneboss.com`.
- `Disallow: /api/` and the sitemap line are in both states (FR-005).
- A flip shows up in the file within 15 s per server instance, with no deploy (FR-006). Search engines
  may keep their copy up to 24 h.
- The response must not be prerendered: `next build`'s route table lists `/robots.txt` as dynamic,
  not static.
- `/sitemap.xml` is unchanged and never lists an address under `/play` (FR-009).
