# Research: Season-End Share Card with a Tracked Link

Read on `origin/main` `81a11366` plus the spec commit `3c06fbe4`, in `.worktrees/red-133` with
Next 16.4.6 installed. Next's own docs were read from `node_modules/next/dist/docs/`.

## R1. `next/og` in Next 16.4.6, and whether it runs under Vitest

**Decision**: draw the card in a `GET` route handler at
`app/card/[cardId]/image/[format]/route.ts` on the Node runtime with
`new ImageResponse(element, { width: 1080, height, fonts, headers })` from `next/og`. The route
file only reads its params and calls `answerSeasonCardImage(cardId, format)` in
`game/server/seasonCard/`, which reads the card and returns either the image or an empty 404. The
image test runs in Vitest's `server` project and calls `answerSeasonCardImage` on PGlite.

**Rationale**:

- `image-response.md` documents the constructor and the route handler shape; `ImageResponse` is a
  `Response`, so the handler returns it as is. `opengraph-image.tsx` would tie the image to a page
  segment and to `alt`/`size` exports, and cannot answer two formats from one file.
- A probe on this worktree, in Vitest's node environment (`--project site`), rendered
  `new ImageResponse(<div …/>, { width: 1080, height: 1080, headers: { 'cache-control': 'public, max-age=60' } })`:
  status 200, `content-type: image/png`, the header kept as given, IHDR width and height 1080, 69 ms.
  A plain Node probe at 1080×1920 took 381 ms cold and weighed 58 KB. So satori, yoga and resvg run
  without Next's request handling; the test does not need a running server.
- With `cacheComponents: true`, a `GET` handler that reads params and the database runs at request
  time (`15-route-handlers.md`, "With Cache Components"); nothing is prerendered.
- The 500 KB bundle limit in the docs applies to the Edge runtime. The route stays on Node, where
  the fonts are read from disk.

**Alternatives considered**: `opengraph-image.tsx` in `app/card/[cardId]/` (one size, metadata
conventions it does not need); the Edge runtime (the font files would count against 500 KB and the
database client is Node's); calling the route through a started Next server in tests (slow, and the
probe shows it is not needed).

## R2. The brand fonts as files

**Decision**: commit static TTFs under the SIL Open Font License 1.1, each family with its
`OFL.txt`:

| File                                              | Source                                                                                        |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `W/assets/fonts/oswald/Oswald-Medium.ttf` (500)   | `https://raw.githubusercontent.com/googlefonts/OswaldFont/main/fonts/ttf/Oswald-Medium.ttf`   |
| `W/assets/fonts/oswald/Oswald-SemiBold.ttf` (600) | `https://raw.githubusercontent.com/googlefonts/OswaldFont/main/fonts/ttf/Oswald-SemiBold.ttf` |
| `W/assets/fonts/oswald/Oswald-Bold.ttf` (700)     | `https://raw.githubusercontent.com/googlefonts/OswaldFont/main/fonts/ttf/Oswald-Bold.ttf`     |
| `W/assets/fonts/oswald/OFL.txt`                   | `https://raw.githubusercontent.com/googlefonts/OswaldFont/main/OFL.txt`                       |
| `W/assets/fonts/barlow/Barlow-Regular.ttf` (400)  | `https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/Barlow-Regular.ttf`           |
| `W/assets/fonts/barlow/Barlow-Medium.ttf` (500)   | `https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/Barlow-Medium.ttf`            |
| `W/assets/fonts/barlow/Barlow-SemiBold.ttf` (600) | `https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/Barlow-SemiBold.ttf`          |
| `W/assets/fonts/barlow/Barlow-Bold.ttf` (700)     | `https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/Barlow-Bold.ttf`              |
| `W/assets/fonts/barlow/OFL.txt`                   | `https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/OFL.txt`                      |

All nine answered 200 on 2026-11-28; a TTF weighs about 105 KB, seven of them about 740 KB.
`seasonCardFonts.ts` reads them once per instance (a memoised promise) with
`readFile(join(process.cwd(), 'assets/fonts/<family>/<file>'))`, the form the docs use and Next's
output tracing follows. `next.config.ts` also lists
`outputFileTracingIncludes: { '/card/[cardId]/image/[format]': ['./assets/fonts/**/*'] }`, so the
files reach the Vercel function even if the tracer misses the joined path. Vitest runs each
workspace from its own folder (`yarn workspaces foreach … run test`), so `process.cwd()` is
`packages/website` in tests too.

The weights are the ones the artboard uses: Oswald 500 (labels), 600 (year, city), 700 (result,
numbers); Barlow 400 (footer), 500 (coach line), 600 (ranking line), 700 (site address).

**Rationale**: `next/og` takes `ttf`, `otf` or `woff` as `ArrayBuffer`s and cannot read
`next/font`. Google's `google/fonts` repository ships Oswald only as the variable
`Oswald[wght].ttf`, which satori draws in its default weight; the static instances live in the
upstream `googlefonts/OswaldFont` repository. The OFL allows bundling and redistribution with the
licence text. The vendored files keep their upstream names next to their licence, like the
binaries in `public/brand/`.

**Alternatives considered**: `@fontsource/oswald` and `@fontsource/barlow` (new dependencies,
refused by FR-011); fetching the fonts from Google at render time (a network call per cold
render and a third-party dependency at runtime); WOFF2 (not supported); one weight per family
(the artboard's hierarchy is drawn with weights).

## R3. Satori's CSS subset against the artboard

**Decision**: the image tree uses only flexbox, absolute positioning, `linear-gradient`,
`repeating-linear-gradient`, `radial-gradient`, borders, radius and `text-transform`. The
artboard's `display: grid` stats block becomes a flex row of two equal columns separated by a
2 px gap on the border colour, which looks the same. Every `div` with more than one child gets an
explicit `display: flex` (satori requires it). The result's size and the top bar's colour follow
the finish:

| Finish                                  | Result size (square / story) | Result colour | Top bar   |
| --------------------------------------- | ---------------------------- | ------------- | --------- |
| `champion`                              | 150 / 180                    | `#fbbf24`     | `#fbbf24` |
| `super_bowl`                            | 112 / 134                    | `#ffffff`     | `#dc2626` |
| `conference`, `divisional`, `wild_card` | 84 / 101                     | `#ffffff`     | `#dc2626` |
| `missed`                                | 112 / 134                    | `#ffffff`     | `#4a2a2a` |

The artboard defines champion (150), semifinals (84) and missed (112), with stories at 1.2×. The
other three finishes take the size of the phrase length they share: "Vice-campeão" with "Fora dos
playoffs", the two other eliminations with the semifinals. Padding 56 (square) or 80 (story), gap
24 or 44, palette `#0f0505` page, `#1a0a0a` blocks, `#3a1c1c` rules, `#f3eaea` text, `#d6c6c6`
muted, `#dc2626` red, `#fbbf24` amber, all from `tailwind.config.ts`'s `site` palette.

**Rationale**: `image-response.md`: "Only flexbox and a subset of CSS properties are supported.
Advanced layouts (e.g. `display: grid`) will not work." The tree is built by plain functions that
return host elements (`div`, `span`), never by function components, so the test can walk it and
read every text and `fontSize` without rendering.

**Alternatives considered**: a raster background image (another file to ship, and the gradients
are in the subset); function components inside the tree (satori accepts them, but the test could
not read the texts without re-implementing the render).

## R4. Image addresses, formats and download

**Decision**: `/card/<id>/image/square` (1080×1080) and `/card/<id>/image/story` (1080×1920). Any
other format answers an empty 404. The Central and the page download with a same-origin
`<a href={imagePath} download={fileName}>`, file names `redzone-boss-temporada-<year>-quadrado.png`
and `redzone-boss-temporada-<year>-stories.png`. The click sends `card_shared` with
`method: 'download'` and the format.

**Rationale**: the `download` attribute works for same-origin links in current browsers, iOS
Safari included; no `fetch` and blob is needed and no `Content-Disposition` header is set, so the
same URL serves the preview, `og:image` and the download. A segment per format keeps one route.

**Alternatives considered**: `?format=` (an unknown query value is easier to cache wrongly);
`square.png` as a folder name (one route file per format).

## R5. Caching the image, and a deleted card on Vercel

**Decision**: a 200 answers `Cache-Control: public, max-age=0, s-maxage=300` and
`X-Robots-Tag: noindex`. A 404 answers `Cache-Control: no-store`. No purge call on deletion.

**Rationale**: the image never changes while the card lives (its facts are frozen), so the only
staleness is a copy served after a deletion. Vercel's CDN keeps a function response for
`s-maxage` seconds; browsers see `max-age=0` and revalidate, so the owner's own browser stops
showing a deleted card at once. Five minutes is half of FR-020's 10-minute bound. The header given
to `ImageResponse` replaces its default (`public, immutable, no-transform, max-age=31536000` in
production), as the probe showed with `public, max-age=60`. `X-Robots-Tag` keeps the images out of
search results; `robots.txt` stays open so preview bots can fetch them (R15).

**Alternatives considered**: `invalidateByTag` or `dangerouslyDeleteByTag` from
`@vercel/functions` 3.9.11 (already installed) with a `Vercel-Cache-Tag` per card: immediate, but
it cannot be tested locally and adds a failure mode to the delete; worth adding only if 5 minutes
proves too long. A long cache plus a purge (same objection). No cache (every preview fetch renders
again; previews and the Central's thumbnail are repeat reads).

A chat app or a social network keeps its own copy of a preview after it fetched it; nothing on
our side can remove that. Flagged in the report.

## R6. A real 404 for an unknown or deleted card's page

**Decision**: `proxy.ts` gains the matcher entry `/card/:cardId` (one segment, so the image routes
are not matched). For a card path, the proxy answers `NextResponse.next()` when
`isSeasonCardId(cardId)` and `seasonCardExists(cardId)` (one primary-key read); otherwise it
rewrites to `/404` with status 404, as it already does for `/admin` without a session. The game's
flag does not apply to `/card`. The page itself still calls `notFound()` when its read finds
nothing (a card deleted between the proxy and the page), which yields the not-found UI.

**Rationale**: with `cacheComponents: true`, "Sending the shell starts the response with a 200,
even when the shell has no visible UI" (`loading.md`, Status codes), and `not-found.md`: "The
response starts streaming from the `<Suspense>` boundary before `notFound()` runs, so it keeps its
`200` status". The docs' own advice for a real 404 is a check in Proxy. `proxy.ts`'s comment on
`/admin` records the same finding. Proxy runs on Node in Next 16 (`16-proxy.md`, Runtime), so the
existing Drizzle connection (`getDatabase`) is usable there.

**Alternatives considered**: `notFound()` only (soft 404, refused by FR-016 and FR-027); the
Supabase data API from the proxy (the table has no policy, and a select policy for `anon` would let
anyone list every card); a security-definer SQL function for the existence check (a database
object for what one Drizzle read does).

## R7. The unguessable id

**Decision**: `newSeasonCardId()` in `L/services/seasonCard/` returns
`randomBytes(16).toString('base64url')` from `node:crypto`: 128 random bits, 22 URL-safe
characters, derived from nothing. `isSeasonCardId(value)` in `S/utils/seasonCardId.ts` checks
`^[A-Za-z0-9_-]{22}$`; the proxy, the route and the delete action's schema use it, so a malformed
id is a 404 or an invalid input before any read. A primary-key collision (probability about
2⁻¹²⁸ per pair) fails the insert, and the action's `failed` answer covers it.

**Rationale**: FR-007 asks for at least 128 bits and no derivation. `base64url` is already
URL-safe. The league owns the insert, so it owns the generator; the shape check is shared because
the site reads it in three places.

**Alternatives considered**: `crypto.randomUUID()` (122 random bits, under FR-007); a database
default (`gen_random_uuid()`, same 122 bits, and the shape check would differ).

## R8. RLS for `season_cards`

**Decision**: `.enableRLS()` on both tables with no policy, as every game table
(`T/db/rowLevelSecurity.test.ts` checks it for all). The Supabase data API, with the anon or a
user key, reads no row and writes none. The server, connected as `postgres` through Drizzle, is the
only reader and writer: the page and the image read one card by its id (the public read is "by id,
through the server only"); the create action writes for the session's own career; the delete
action deletes `where id = ? and user_id = ?` (the owner write).

**Rationale**: the spec's "public read by id through the server only, owner write" is exactly what
the absence of policies plus the server's checks gives. A policy would only open the data API,
which nothing here uses. A test in `D/schema/seasonCards.test.ts` proves the `authenticated` role
sees no card, even its own, and cannot insert one.

**Alternatives considered**: an owner policy (`auth.uid() = user_id`) for select and delete (opens
the data API to the browser for no use, and the browser never talks to Postgres in this game).

## R9. One card per career season, also for two requests at once

**Decision**: a unique index `season_cards_career_season_unique (career_id, season_id)`. The
create service, in one transaction: locks the account's `users` row (`select … for update`), reads
the career season's card and returns it when it exists (no count, no event), otherwise counts,
inserts the card and its creation row. A double click therefore makes one card and the second
request answers the same one with `created: false`. The unique index is the backstop.

**Rationale**: FR-005. Locking the account serialises that account's creations only, which also
keeps the limit exact (R10). `insert … on conflict do nothing` alone would let two requests both
pass the limit check.

**Alternatives considered**: an advisory lock on a hash of the user id (same effect, harder to
read); retrying on a unique violation (the losing request would have spent a creation).

## R10. The 10-per-24-hours creation limit

**Decision**: `season_card_creations (id uuid default gen_random_uuid(), user_id uuid, created_at
timestamptz default now())`, index `(user_id, created_at)`. Inside the create transaction:
`count(*) where user_id = ? and created_at > now - interval '24 hours'`; at 10 the service throws
`ApiError('Too many cards today. Try again tomorrow.', 429)`, which `playerAction` turns into
`{ ok: false, error: 'not_allowed', message }`. A creation inserts one row and deletes that
account's rows older than 24 hours. The clock is a parameter (`now: Date`) so the test can move it.

**Rationale**: FR-006: the count survives a deletion and holds no card content (no card id, no
fact). Pruning keeps the table at most 10 rows per account. `deleteCareers` leaves these rows: they
belong to the account, not the career. `season_card_creations.user_id` points at `users.id` with
`on delete no action`, the convention of every table that points at an account here: a future
account deletion deletes these rows first, as `deleteCareers` does for the career tables.

**Alternatives considered**: counting `season_cards.created_at` (a deletion would reset the
count); a counter column on `users` (a schema change to a shared table, and a sliding window needs
timestamps anyway).

## R11. `deleteCareers` and its foreign-key coverage test

**Decision**: `deleteSeasonRows` (`L/services/career/careerDeletion/`) deletes
`season_cards where career_id in scope.careerIds`, before `seasons` and `careers` go.
`deleteCareers.test.ts` adds `'season_cards'` to `CAREER_TABLES`, and
`careerWithEverythingForTest` writes one card for the active career's season by SQL, so the first
test proves the row goes and "knows every table that points at what a career owns" stays green
(`season_cards` points at `careers` and `seasons`).

**Rationale**: FR-023. The project deletes explicitly in `careerDeletion/` rather than with
`on delete cascade`; the coverage test fails the day a table pointing at a career is missed.

**Alternatives considered**: `on delete cascade` on the foreign keys (unlike every other career
table, and the coverage test would still list it).

## R12. Spec 057's city-only table, moved to a shared source

**Decision**: `S/constants/cityOnlyTeams.ts` exports
`CITY_ONLY_TEAMS: Record<string, { city: string; abbreviation: string }>` for the 32 team ids,
values moved word for word from `T/db/demoLeague/demoTeams.ts` (New York `NYC`, New Jersey `NJE`,
Los Angeles `LAX`, Orange County `ORA`, …). `demoTeams.ts` keeps its stadium fields and takes
`city` and `abbreviation` from the shared table. `demoLeague.test.ts` and `applyDemoLeague.test.ts`
pass unchanged. A shared test checks 32 entries, unique three-letter abbreviations and the four
split cities.

**Rationale**: FR-009: one source the demo league and the card both read. `@endzone/shared` is
already a dependency of tools, league and website; `lint:arch` forbids only tools → website.

**Alternatives considered**: importing `demoTeams` from the website (tools is not a website
dependency); a copy in the website (two tables).

## R13. The card's text, and the forbidden-names test

**Decision**: `seasonCardText(facts)` in `S/utils/seasonCardText.ts` returns every string drawn on
the card and shown on the page (contracts/seasonCardText.md). The image tree and the page render
only these strings plus numbers already inside them. The forbidden-names test,
`T/db/demoLeague/seasonCardMarks.test.ts`, builds the text for each of the 32 ids of
`CITY_ONLY_TEAMS` × the six finishes × ranked or not (384 texts, a neutral username), and checks
it against: the 32 nicknames and 32 abbreviations from `readRealMarks().teams` (spec 057's
source), "NFL", "AFC", "NFC" and "Super Bowl". The footer is excluded from that check and asserted
word for word, there and in the image test.

**Open point (plan Q1)**: the Saints' abbreviation is `NO`, and the ranking line says "no ranking".
A whole-word, case-insensitive match fails every ranked card. Proposed default, pending the owner:
abbreviations are matched case-sensitively against the text as drawn (each string with the
uppercase transform the image applies to it, `uppercase: true` in the builder's line metadata);
nicknames and the four league words case-insensitively. The test task waits for the owner's answer;
the builder and the image do not.

**Rationale**: the builder in shared is the only place both the tools test and the site can import.
Testing the builder's output covers the image and the page, because neither writes text of its own
(the code-scan test and the image tree test hold them to it).

**Alternatives considered**: the test in the website, reading `teams.name` from the PGlite database
(the same values, not the same source as 057); scanning rendered PNGs with OCR (no such tool here,
and slow).

## R14. The coach's ranking position

**Decision**: at creation, `loadRankingBoards(db, userId, now).me?.career?.position ?? null`. It
runs once, before the transaction, and only when no card exists for the career season. A coach
not on the career board (left the ranking, admin, no points) gets `null` and no ranking line.

**Rationale**: FR-008 and the Clarifications ("the career board at the moment the card is made").
`loadRankingBoards` already finds a coach's own row outside the first 100 and already leaves out
admins and hidden coaches. It reads a constant number of queries.

**Alternatives considered**: a dedicated position query (duplicates `buildBoards`' ordering and
tie rules).

## R15. The public page

**Decision**: `app/card/layout.tsx` mounts `AccountOriginCapture`, `PostHogProvider` with
`PostHogPageView` in `Suspense`, `SiteShell`, and the children in `Suspense` (the page reads the
session and the database at request time). `app/card/[cardId]/page.tsx` reads the card with
`readPublicSeasonCard(cardId)`, the session with `readSessionUserId()` and the flag with
`isGameOpen()`, and renders `SeasonCardPage` with plain props: the card's text, the image paths,
`isOwner`, `signedIn`, the Jogar address. No account id or email is passed to any component.
`generateMetadata` reads the same card and returns: title "<username> · Temporada <year> · Redzone
Boss", description "<result>, campanha <record>. Um card de Redzone Boss.", `openGraph` (`type:
'website'`, `locale: 'pt_BR'`, `siteName`, `url` = `<SITE_CONFIG.url>/card/<id>` without UTM, image
`/card/<id>/image/square` 1080×1080 `image/png` with alt), `twitter.card: 'summary_large_image'`,
`robots: { index: false, follow: false }`, `alternates.canonical` the same address.

- Crawlers: Next serves blocking metadata in `<head>` to the user agents in `htmlLimitedBots`
  (facebookexternalhit, Twitterbot, WhatsApp, Slackbot, …) and streams it to browsers
  (`generate-metadata.md`, "With Cache Components"). The quickstart reads the tags with
  `curl -A "facebookexternalhit/1.1"`.
- `robots.txt` stays as it is. Twitterbot and facebookexternalhit obey `robots.txt`, so a
  `Disallow: /card/` would stop every preview; `noindex` in the page and `X-Robots-Tag` on the
  images keep both out of search results. The sitemap stays a fixed list, already pinned by
  `sitemap.test.ts`.
- The page follows `SiteShell`'s fonts (Barlow text, Oswald display) and the site's `Wordmark`,
  like the not-found page. The artboard's body text is Geist: a small deviation, listed in the plan.
- "Jogar" leads to `/play?<utm>` when `isGameOpen()` and to `/?<utm>` otherwise; the three UTM
  values come from the card's year, so they match the shared link even when a chat app trimmed
  the query.
- The owner is the signed-in session whose id equals the card's `user_id` (`users.id` is the
  Supabase account id). `readSessionUserId()` has no side effect, unlike `verifyPlayer()`, which
  counts a new account.

**Alternatives considered**: putting the page in `app/(site)/` (the site layout adds GA, GTM and
the waiting-list capture, and the site header with its game button); passing the user id to the
client to compare there (FR-017 forbids the account id in the HTML).

## R16. The Central: where the card section sits and how it gets its data

**Decision**: the dashboard page reads `getOwnSeasonCard(player)` when the hub's season is
`completed`, as it reads the bracket, and passes `seasonCard: OwnSeasonCard | null` through
`DashboardScreen` → `HqPage` → `HqContent` → `WeekGameCard` → `SeasonCompleteView`. A new
`SeasonShareSection` sits between "Your run/Your season" and `StartSeasonAction`, as the artboard
draws it. `createSeasonCard` and `deleteSeasonCard` go through `playerAction`, whose `refresh()`
re-renders the page with the new state.

**Rationale**: the same path the bracket already takes; no client fetching, no new context. The
section only renders inside `SeasonCompleteView`, which only renders while the season is complete,
so `null` always means "no card yet".

**Alternatives considered**: adding the card to the hub snapshot (`loadHubSnapshot` in league,
read on every Central load all season long); a client fetch on mount (a loading state the
artboard does not have).

## R17. The shared link's host

**Decision**: "Copy link" builds `<window.location.origin>/card/<id>?utm_source=card&utm_medium=share&utm_campaign=season-<year>`.
`og:url` and `canonical` use `SITE_CONFIG.url`.

**Rationale**: the origin is the address the coach is on: `https://redzoneboss.com` in
production, `http://localhost:<port>` locally, where `NEXT_PUBLIC_SITE_URL` is unset and
`SITE_CONFIG.url` would point at production. The canonical must be the real site.

**Alternatives considered**: `SITE_CONFIG.url` for the copied link (a local copy would open
production, where the card does not exist).

## R18. Events

**Decision**: as the spec's Measurement, typed in `eventProperties.ts`:
`card_generated` and `card_deleted` from `captureServerEvent` in the actions, after the write and
only when it happened (an existing card answered again sends nothing; a refused delete sends
nothing); `card_shared` from `trackEvent` on the click (download) or after the clipboard resolves
(copy); `card_link_opened` from `trackEvent` once per page view, in a client component with a ref
guard against React's double effect in development. No event carries the username.

**Rationale**: Measurement and constitution VI: outcomes from the server; the share click and the
anonymous visitor's open only the browser sees, and the open needs PostHog's anonymous id for the
funnel to `account_created`.

**Alternatives considered**: `card_link_opened` from the server (no anonymous id; the funnel
would never join).

## R19. Charts on Aquisição

**Decision**: three charts appended to `ACQUISITION_DASHBOARD` (contracts/dashboard.md):
"Cards da temporada" (trends, daily: `card_generated`, `card_shared`, `card_deleted` totals and
`card_link_opened` `dau` with `is_owner: false`), "Cards compartilhados por método" (trends,
`card_shared` broken down by `method`, bars) and "Do card à conta" (funnel `card_link_opened`
`is_owner: false` → `account_created`, 7 days). The snapshot in
`existingDashboards.test.ts.snap` is regenerated with `-u` on that file alone, and the diff is
checked to add exactly these three entries to Aquisição and change nothing else.

**Rationale**: the builders already support per-series properties (`TrendSeries.properties`),
`dau`, a breakdown and funnel step properties (`ChartStep.properties`, boolean values allowed).
`catalogCoverage.test.ts` requires each of the four events on a chart.

**Alternatives considered**: a separate "Cards" dashboard (the spec names Aquisição, and the lock
would stay untouched, but the owner reads acquisition in one place).

## R20. Copying the link

**Decision**: `navigator.clipboard.writeText(url)`. On success the button reads "Copied" ("Link
copiado" on the page) for 2 seconds and `card_shared` `copy_link` is sent. On a refusal or a
missing API, a read-only text field with the link appears, focused and selected, and no event is
sent.

**Rationale**: US1 scenarios 4 and 5. The admin's `queueCard` uses the same try/catch.

## R21. Deleting from the card's page

**Decision**: the owner's "Apagar card" opens the confirmation; on success the action's
`refresh()` re-renders the page, whose read now finds nothing, and the site's not-found page shows
in its place. Any later visit gets the proxy's real 404.

**Rationale**: no artboard draws a "deleted" state; the not-found page is what every holder of the
link now sees, which confirms the deletion to the owner.

**Alternatives considered**: a redirect to the Central (the owner may not be playing any more; the
game may be closed for them).

## R22. Who may delete

**Decision**: `deleteSeasonCard` uses `playerAction` with `allowDismissed: true` and
`refreshes: true`. A coach waiting on a job offer after a dismissal can still remove a public page
with their username. The comment on `allowDismissed` in `G/server/actions/types.ts` ("the one
action a dismissed coach may take") is reworded to "an action a dismissed coach may take", the
only change to that file.

**Rationale**: a public page with the username needs a way out at any time (US3's "Why"). The
create action keeps the default: a dismissed coach has no season-end block.

**Alternatives considered**: refusing the delete until the coach picks an offer (the card would
stay public against the owner's wish).
