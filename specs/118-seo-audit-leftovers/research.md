# Research: The SEO Audit's Leftovers

## R1. How `robots.ts` reads the game flag

**Decision**: `robots.ts` is an async default export. It runs `await connection()` from
`next/server`, then `await isGameOpen()` from `@/lib/gameAvailability`, and builds its rules from the
boolean. No new helper, no new cache and no new fallback.

**Rationale**:

- FR-006 asks for the same flag, the same short cache and the same fallback as the game and the site's
  game button. `isGameOpen()` is exactly that: a 15 s per-instance cache, a 2 s read timeout, the last
  known answer when a read fails, and closed when nothing was ever read. The proxy
  (`proxy.ts`), the maintenance page, `mayPlay` and `readGameButtonState` all go through it.
- Next 16 docs: `robots.ts` "is a special Route Handler that is cached by default unless it uses a
  Request-time API". With `cacheComponents: true` the file would otherwise be prerendered at build and
  freeze the flag until the next deploy, which FR-006 forbids. `connection()` is the request-time API
  the repository already uses for this (`readGameButtonState`, `gameLeagueIdentity`), and it must come
  first because `isGameOpen()` reads the clock, which `cacheComponents` only allows after request data
  (the comment in `readGameButtonState.ts` says so).
- The repository sets no route segment config (`dynamic`, `revalidate`) anywhere. The docs link that
  config to the mode without Cache Components, so it is not the tool in this app.
- Freshness: a flip reaches `robots.txt` within 15 s per server instance, and no deploy is needed.
  Search engines keep the file up to a day anyway (spec, edge cases).

**Alternatives considered**:

- _`export const dynamic = 'force-dynamic'` or `revalidate`_: segment config of the other caching
  mode, used nowhere in the repo; rejected for the reason above.
- _`'use cache'` with `cacheLife`_: a second cache next to the 15 s one, so two answers could
  disagree for a while and FR-006 asks for the same cache. Rejected.
- _A new read of `feature_flags` in `robots.ts`_: a second reader with its own timeout and fallback.
  Rejected, it duplicates `isGameOpen`.
- _A static `public/robots.txt` edited when the game opens_: needs a deploy per flip. Rejected.

## R2. What `robots.txt` says in each state

**Decision**:

- Flag on: `User-Agent: *`, `Allow: /`, `Disallow: /api/`, then `Sitemap: https://redzoneboss.com/sitemap.xml`.
- Flag off, never read, or unreadable with no previous answer: the same plus `Disallow: /play`, in the
  order it has today (`/play`, then `/api/`), so the closed answer is byte-for-byte what is served now.

**Rationale**: FR-003 to FR-005 and FR-008 (the owner's clarification: the rule follows the flag both
ways). With the flag off a crawler that fetched `/play` would only get the 503 maintenance page,
so keeping it out is the safe state. `/maintenance` is not disallowed today and stays so, since the
audit's finding 21 concerns `/play` only.

**Alternatives considered**:

- _Never disallow `/play`, relying on noindex alone_: rejected by the owner's clarification, and while
  closed the crawl budget is wasted on 503s.
- _Disallow only while closed for non-invited users_: crawlers have no session; the public flag is the
  rule (spec, edge cases).

## R3. The form of noindex on every `/play` response

**Decision**: keep the game layout's `robots: { index: false, follow: false }` metadata (it renders
`<meta name="robots" content="noindex, nofollow">`) and add `X-Robots-Tag: noindex, nofollow` to every
response under `/play`, through `headers()` in `next.config.ts` with two rules whose sources are
`/play` and `/play/:path*`, the same entries as the proxy's matcher. The rules are built by
`lib/playNoindexHeaders.ts`.

**Rationale**:

- Evidence, live site, 2026-11-25: `curl -A <ua> https://redzoneboss.com/play/login` for `curl`,
  `Googlebot` and `bingbot` shows `<meta name="robots">` before `</head>` (about byte 2032 against
  2843). So on the account screens the tag is already in the head, and the audit's finding 2 (metadata
  streamed into the body for dynamic pages) does not bite there. No route needs a metadata change.
- Gaps the head cannot close, which is why a header is also needed for "every response" (FR-007):
  - `/play` and every game screen without a session answer a redirect to `/play/login` (the entry
    page and `verifyPlayer` call `redirect()`), and `/play/auth/callback` is a route handler. These
    have no head.
  - While the game is closed the proxy answers 503 with a rewrite to `/maintenance`, whose own layout
    carries noindex; a header on the `/play` address makes the signal uniform instead of relying on
    which page the rewrite lands on.
  - Streaming metadata can place the tag in the body for clients not on Next's bot list (audit
    finding 2); the header does not depend on it.
- The spec's assumption allows this: "if the noindex is not readable without scripts on some `/play`
  response, the plan picks the form that is (a head tag or a response header)". The head tag stays, so
  this adds no second rule to maintain: both say the same thing.
- `next.config.ts` `headers()` is declarative, applies before the proxy and does not depend on the
  flag read, so a slow or failed flag read cannot remove it. Sources mirror the proxy's matcher; a test
  holds them in step.
- Google reads `X-Robots-Tag` like the meta tag, and follows a redirect to the target page, so the
  header on a redirect is harmless.

**Alternatives considered**:

- _Set the header in `proxy.ts`_: it already runs for `/play`, but it would touch three return paths
  (next, the Server Action 404, the rewrite), couple SEO to the flag logic and change a file whose
  tests guard the closed game. Rejected.
- _Per-page `metadata`_: the layout already covers every page and no page overrides it; repeating it
  adds nothing.
- _Head tag only_: leaves the redirects and route handlers without a signal.
- _Header only, drop the layout metadata_: removes a working signal and changes existing behavior for
  no gain (FR-011).

**Risk**: that `next.config` headers survive the proxy's `rewrite` to `/maintenance` with status 503
is expected (headers are resolved on the request path before the proxy) but not documented. The
quickstart checks it with the flag off, and if it fails, the header moves to `proxy.ts`.

## R4. Removing the keywords meta

**Decision**: delete the `keywords` array from `metadata` in `app/(site)/layout.tsx`. Nothing else in
that object changes. `grep -rn keywords packages/website` finds no other place that sets it, in the
site, the game, the admin or the maintenance page.

**Rationale**: FR-001 and FR-002. Next omits the tag when the key is absent. Authors, creator,
publisher, format detection, the contact meta, the Google verification tag and the robots rules stay
in the same object, so the head's other tags are as before (Open Graph, title, description and
canonical come from the home page's own `metadata`).

**Alternatives considered**: set `keywords: null`. Not needed, since an absent key already renders
nothing, and it would leave a line that suggests the tag still matters.

## R5. The www redirect

**Decision**: no code. The quickstart gives the owner's step (Vercel project, Settings, Domains,
`www.redzoneboss.com`, redirect to `redzoneboss.com` with status 308) and three `curl -sI` checks.

**Rationale**: FR-010 and the issue's scope: the redirect is a Vercel Domains setting. The audit
measured `https://www` as 307 and `http://www` as 308 to `https://www`, then 307. After the owner's
step every hop must be 308 or 301 (SC-005). It is checked with `curl`, not with a test, and it is
checked after the merge and the owner's setting, so it is the last quickstart item.

**Alternatives considered**: a `redirects()` rule in `next.config.ts` with `permanent: true` and a
`has: host` condition. It would work but moves a hosting concern into code, adds a rule that never
runs on local, and the issue says it is not code.

## R6. The sitemap

**Decision**: no change. `app/sitemap.test.ts` asserts the exact list of five public addresses with
`toEqual`, so FR-009 is already proven and stays so.

## R7. Tests and the revert check

**Decision**: each behavior gets a test written first and shown failing against the current code:

- `app/robots.test.ts`: the flag on, off, row missing and unreadable (closed), a later flip after the
  15 s cache window, and that `connection()` runs before the flag is read (the guard against the file
  being prerendered). The flag is read through the real `isGameOpen`, with only the Supabase client
  mocked, so "same cache, same fallback" is exercised, not assumed. The existing closed-state
  expectation is kept as it is.
- `app/(site)/layout.test.tsx` and the home page test: no `keywords`, and the other keys intact.
- `lib/playNoindexHeaders.test.ts`: the header value, the two sources equal to the proxy's matcher
  entries for `/play`, and what `next.config.ts` returns from `headers()`.
- `app/play/layout.test.ts`: the game layout's `robots` metadata is noindex and nofollow.

The revert check (Polish phase) reverts each source change in turn and confirms the matching test
fails, then restores it.

**Rationale**: constitution II and the bug fix policy in `CLAUDE.md`; the findings of earlier SEO
specs (RED-55) were also fixed with tests of this shape.

## R8. Measurement

**Decision**: no event and no dashboard change; the measure is Search Console's page indexing report
(spec, Measurement). Because `packages/website/lib/analytics` is untouched, `/sync-dashboards` is not needed after
the merge.

## R9. Open question for the owner

None. The two points the spec left open were answered on 2026-11-25 (account screens stay noindex;
`robots.txt` follows the flag both ways). The choice of the response header in R3 is inside the
spec's assumption and does not change scope.
