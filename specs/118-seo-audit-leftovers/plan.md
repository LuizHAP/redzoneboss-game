# Implementation Plan: The SEO Audit's Leftovers

**Branch**: `lpansarini/red-118-site-sobras-da-auditoria-de-seo` | **Date**: 2026-11-25 | **Spec**:
[spec.md](spec.md)

**Input**: Feature specification from `specs/118-seo-audit-leftovers/spec.md`

## Summary

Three leftovers of the RED-55 audit (`specs/055-site-seo/audit.md`, findings 24, 21 and 19):

- **Keywords meta (US2)**: delete the `keywords` entry from the site layout's `metadata`. It is the
  only place the repository sets it.
- **Crawling and indexing of `/play` (US1)**:
  - `app/robots.ts` becomes dynamic. It calls `connection()` and then `isGameOpen()`, the helper the
    game's proxy and the site's game button already use, so it has the same 15 s cache and the same
    fallback (closed when never read). `Disallow: /play` is in the answer only while the flag is
    off; `Disallow: /api/`, `Allow: /` and the sitemap line are always there.
  - Every `/play` response gets `X-Robots-Tag: noindex, nofollow` from `next.config.ts` `headers()`,
    on top of the `robots` metadata the game layout already sets. The header is readable without
    parsing HTML and also covers the redirects, the 503 maintenance rewrite and the route handler
    that carry no head.
- **www redirect (US3)**: no code. A quickstart step for the owner in Vercel Domains and the `curl`
  commands that check it.

No new event, no dashboard change, no database change, no screen change.

## Technical Context

**Language/Version**: TypeScript 5, React 19, Next.js 16.4.6 (App Router, `cacheComponents: true`),
Node 24.

**Primary Dependencies**: `next` metadata route `robots.ts`, `next/server` `connection()`,
`next.config.ts` `headers()`, the existing `@/lib/gameAvailability` (Supabase client over
`feature_flags`).

**Storage**: none new. Reads the existing `feature_flags` row `key = 'game'`.

**Testing**: Vitest `site` project (Node) for `app/robots.test.ts`, `lib/playNoindexHeaders.test.ts`
and the site layout test; the `game` project (jsdom) for `app/play/layout.test.ts`. Manual: `curl`
against the local stack and the live site, in the Orca browser for the page heads.

**Target Platform**: Vercel (redzoneboss.com), several instances; the flag cache is per instance.

**Project Type**: web application, `packages/website`.

**Performance Goals**: no regression. `robots.txt` was prerendered and now reads the flag at most
once per 15 s per instance, with a 2 s read timeout; crawlers fetch it rarely.

**Constraints**: a flag change reaches `robots.txt` with no deploy (FR-006); nothing changes in how
the game, the site or the maintenance page look or answer (FR-011); the www redirect is not code
(FR-010); no loosened assertion (FR-012).

**Scale/Scope**: 3 source files changed (`robots.ts`, `(site)/layout.tsx`, `next.config.ts`), 1 new
(`lib/playNoindexHeaders.ts`), tests alongside.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design: no change._

| Principle                                   | How this plan complies                                                                                                                                                                                                                                                                                | Result |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-Driven from Linear                  | Spec holds RED-118 verbatim and both clarifications. Every changed file maps to an FR (Project Structure). Nothing outside the spec is built; the sitemap and the maintenance and admin heads are untouched.                                                                                          | Pass   |
| II. Tested Rules (NON-NEGOTIABLE)           | Every changed behavior is test-first and proven to fail with its change reverted (tasks T018 to T020 in Polish): the robots answer for each flag state, the freshness guard (`connection()` before the flag read), the keywords removal, the noindex header and its wiring. No assertion is loosened. | Pass   |
| III. Code Organization                      | camelCase files named for what they do (`playNoindexHeaders.ts`), types inline in the one file that needs them, no barrel, no `index` files, `robots.ts` and `layout.tsx` keep the names Next owns. All files stay far below the size limits. Comments only for the non-obvious why.                  | Pass   |
| IV. Server-Authoritative and Deterministic  | The simulation is not touched.                                                                                                                                                                                                                                                                        | Pass   |
| V. Isolated Environments and Versioned Data | No schema or migration. Manual checks flip the flag only on the local Supabase; the live site is only fetched with `curl` (read-only).                                                                                                                                                                | Pass   |
| VI. Measured Features                       | The spec's Measurement section says why there is no event: crawlers do not run the analytics. The measure is Search Console. No catalog or dashboard change, so `/sync-dashboards` is not needed after the merge.                                                                                     | Pass   |

## Project Structure

### Documentation (this feature)

```text
specs/118-seo-audit-leftovers/
├── plan.md              # This file
├── research.md          # Decisions, rationale, alternatives
├── data-model.md        # The flag, its cache and the derived crawl answers
├── quickstart.md        # Automated commands, manual steps, the owner's Vercel step
├── contracts/
│   ├── robots.md        # robots.txt for each flag state
│   ├── playNoindex.md   # head and headers of every /play response
│   └── siteHead.md      # the site's head: the keywords meta is gone, the rest unchanged
├── checklists/
│   └── requirements.md  # Spec quality checklist (from the spec step)
└── tasks.md             # Task list
```

### Source Code (repository root)

```text
packages/website/
├── next.config.ts                       # CHANGED: headers: async () => playNoindexHeaders()  (FR-007)
├── app/
│   ├── robots.ts                        # CHANGED: async; connection() then isGameOpen()  (FR-003 to FR-006, FR-008)
│   ├── robots.test.ts                   # CHANGED: one answer per flag state, freshness guard
│   ├── sitemap.ts                       # unchanged; sitemap.test.ts already proves FR-009
│   ├── (site)/
│   │   ├── layout.tsx                   # CHANGED: drop `keywords`  (FR-001, FR-002)
│   │   ├── layout.test.tsx              # NEW: metadata has no keywords, the rest is as before
│   │   └── page.test.tsx                # CHANGED: the home page metadata has no keywords
│   └── play/
│       ├── layout.tsx                   # unchanged: already `robots: { index: false, follow: false }`
│       └── layout.test.ts               # CHANGED: asserts that noindex, nofollow metadata  (FR-007)
└── lib/
    ├── playNoindexHeaders.ts            # NEW: the header rules for /play and /play/:path*  (FR-007)
    └── playNoindexHeaders.test.ts       # NEW: rules, parity with the proxy's matcher, what next.config answers
```

**Structure Decision**: the header rules live in `lib/` as their own file, the way
`lib/campaign/shortLinks.ts` feeds `redirects` in `next.config.ts`, so a test can read them and also
prove what the config answers (`shortLinks.test.ts` does this for the redirects). `robots.ts` needs
no helper: it is 10 lines over the existing `isGameOpen`.

### Files read and confirmed to exist

`packages/website/app/robots.ts`, `app/robots.test.ts`, `app/sitemap.ts`, `app/sitemap.test.ts`,
`app/(site)/layout.tsx`, `app/(site)/page.test.tsx`, `app/play/layout.tsx`, `app/play/layout.test.ts`,
`app/maintenance/layout.tsx`, `lib/gameAvailability.ts`, `lib/gameAvailability.test.ts`,
`components/gameButton/readGameButtonState.ts` (+ test, the pattern for `connection()` before the
flag), `proxy.ts` (+ test), `lib/opensWhileClosed.ts`, `lib/campaign/shortLinks.ts` (+ test, the
pattern for testing `next.config.ts`), `next.config.ts`, `vercel.json`.

### Validation limits, contract status, design source, states, copy

- **Validation limits**: no field is written. Not applicable.
- **Contract status**: the contracts here are the ones this feature ships (robots.txt and response
  headers); there is no backend half.
- **Design source**: none; nothing on screen changes (spec, "Design source").
- **States**: no screen states. The flag has three: on, off, unreadable (falls back as described).
- **Copy**: no new string.

## Complexity Tracking

No violations. Nothing to justify.
