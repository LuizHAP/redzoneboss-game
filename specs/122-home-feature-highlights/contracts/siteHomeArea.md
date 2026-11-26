# Contract: what the site exposes

No new URL, no API route, no new environment variable. The interface is two server functions, one
reader the home consumes, one area, one header item, three copy keys and one anchor.

## `getLatestHighlights()` (server only)

`packages/website/game/server/data/releases/getLatestReleases.ts`, beside `getLatestReleases`:

```ts
function getLatestHighlights(now?: number): Promise<ReleaseHighlights[]>;
```

- One entry per non-draft release with a `v<int>.<int>.<int>` tag, newest version first, up to 30,
  each `{ version, deployedAt, highlights }` (`deployedAt` from the body's `Deployed` line through
  `parseDeployedAt`, `undefined` when unreadable); `highlights` may be empty. Never throws; `[]` means none or unreadable.
- Shares **one** fetch and **one** cache with `getLatestReleases()`: a good answer is kept for 5
  minutes (`RELEASES_CACHE_MS`), a failed read or a missing token for 60 seconds
  (`RELEASES_FAILURE_CACHE_MS`). A call to either function inside that window makes no request, and
  the first call of either fills both.
- `fetchGithubReleases(fetchImpl = fetch)` makes the request of RED-121's `externalCalls.md`
  unchanged (`GET .../releases?per_page=30`, bearer token, 3 second limit) and returns
  `{ releases, highlights, failed }`. `releases` is built exactly as before.

## `readHomeHighlights()` (server only)

`packages/website/components/highlightsSection/readHomeHighlights.ts`

```ts
const readHomeHighlights: () => Promise<HomeHighlightCard[]>;
```

1. `await connection()` first (the cache reads the clock; `cacheComponents` allows it only in a
   dynamic render), like `readGameButtonState`.
2. `selectHomeHighlights(await getLatestHighlights())`.
3. Never throws: an unexpected error returns `[]` and logs a `[releases]` warning.
4. Wrapped in React's `cache`: one answer per request, shared by the header item and the area.

`selectHomeHighlights(releases)`: the first 5 releases, newest first, their highlights flattened in
bullet order, a repeated trimmed headline kept once (the newer), the first 3.

## The area: `HighlightsSection`

`packages/website/components/highlightsSection/highlightsSection.tsx`, an async server component,
rendered by `SitePage` inside `<Suspense>` right after `FeaturesSection` and before `FaqSection`.

| Input (`readHomeHighlights()`) | Output                                                                            |
| ------------------------------ | --------------------------------------------------------------------------------- |
| `[]`                           | `null`: no section, no heading, no band, no message                               |
| 1 to 3 highlights              | `<section id="novidades">` with the eyebrow, the title and one card per highlight |

- `id` is `HIGHLIGHTS_ANCHOR` = `novidades` (`highlightsAnchor.ts`), the anchor the header item uses.
- Eyebrow `NOVIDADES NO JOGO` (`siteCopy.newsEyebrow`), title `O que chegou ao jogo`
  (`siteCopy.newsTitle`), a list of cards.
- A card, as the artboards draw it: a row with the version chip (`v1.1.0`, the release the highlight
  came from, red chip, Oswald) and the date beside it (`25 nov 2026`, muted), then the headline in
  an `h3` and the sentence in a `p`. All plain text. **No link and no button** (FR-018a), no commit
  and no address (FR-016, owner approved the card with version and date, 2026-11-25).
- The date is `formatHighlightDate(deployedAt)` (`pt-BR`, UTC, `day month year`, the month short
  and without its dot: `2026-11-25T14:03:00Z` gives `25 nov 2026`). A release whose date could not
  be read shows the chip alone.
- Placement and look: plan, "Artboards mapped to the site". The rest of the home is not changed: with
  no highlight the page is today's page.
- Rendered inside a `Suspense` with no fallback, so the static shell, the sign-up form and the FAQ
  never wait on the read, and a failed or slow read leaves the page as it is today (FR-015).

## The header item: `HighlightsNavLink`

`packages/website/components/highlightsNavLink/highlightsNavLink.tsx`, an async server component,
rendered by `SiteHeader` inside `<Suspense>` between "RECURSOS" and "FAQ", in the nav's
`min-[760px]` group.

| Input (`readHomeHighlights()`) | Output                                                      |
| ------------------------------ | ----------------------------------------------------------- |
| `[]`                           | `null`                                                      |
| 1 or more                      | `<a href="/#novidades" className={className}>NOVIDADES</a>` |

- It is a plain `<a>` with the header's `NAV_LINK` class, like the other items, so it is measured
  as they are (they send nothing); no `WrapperLink`, no event (FR-021).
- It appears exactly when the area does, because both render one cached value (plan, "How the
  header learns about the highlights"). It shows in the header of every site page that has the
  header (home, privacy, partners, supporters); its address leads to the home.

## Copy keys (Portuguese, `lib/siteCopy/types.ts` and `siteCopyPtBr.ts`)

| Key           | Value                  | Used by            |
| ------------- | ---------------------- | ------------------ |
| `navNews`     | `NOVIDADES`            | the header item    |
| `newsEyebrow` | `NOVIDADES NO JOGO`    | the area's eyebrow |
| `newsTitle`   | `O que chegou ao jogo` | the area's `h2`    |

## States

| State                                      | Home                                                               | Header item |
| ------------------------------------------ | ------------------------------------------------------------------ | ----------- |
| highlights exist in the last 5 releases    | the area, up to 3 cards                                            | shown       |
| none (`v1.1.0`, `v1.1.1` today)            | today's page                                                       | hidden      |
| GitHub down, token missing or expired      | today's page, no message                                           | hidden      |
| the read is still in flight                | the static shell, nothing in the hole                              | hidden      |
| the newest release is newer than the cache | the previous state until the cache time passes (at most 5 minutes) | same        |

## Environment

`GITHUB_RELEASES_TOKEN` and `GITHUB_RELEASES_REPO` are RED-121's. The home reads the same two, so it
shows nothing without the token. To check the area before the first real highlight, point
`GITHUB_RELEASES_REPO` at a scratch repository whose Release carries a `## Home highlights` section
(quickstart).
