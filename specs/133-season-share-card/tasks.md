---
description: 'Task list for RED-133: season-end share card with a tracked link'
---

# Tasks: Season-End Share Card with a Tracked Link

**Input**: Design documents from `specs/133-season-share-card/`

**Prerequisites**: plan.md, spec.md (decisions in "Clarifications"), research.md, data-model.md,
contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing
before its code. The revert check in `quickstart.md` section 2 proves each one fails with the
behaviour removed.

**Organization**: grouped by user story, in the spec's priority order. Paths are from the
repository root; `W/` stands for `packages/website/`, `G/` for `packages/website/game/`, `L/` for
`packages/league/src/`, `S/` for `packages/shared/src/`, `D/` for `packages/database/src/`, `T/`
for `packages/tools/src/`. Website tests run with `yarn workspace @endzone/website run test <path>`
(the `server` project for `G/server/**`, `site` for `W/app`, `W/lib`, `W/components` and
`W/proxy.test.ts`, `game` for the rest of `G/`); league, shared, database and tools tests with
`yarn workspace @endzone/<name> run test <path>`. Server tests read
`serverEventsForTest('<event>')` (`@game/server/testing/testAnalytics`); browser tests mock
`@/lib/analytics/trackEvent`; site-project tests of client components start with
`// @vitest-environment jsdom`. A server test completes the career's season with
`update seasons set status = 'completed'` and sets the team's `team_stats` row (wins, losses,
ties, points, `playoff_finish`). Add no comment that narrates a task or cites an FR or task ID; a
comment is only for a non-obvious why. Never start the site's dev server. Do not touch
`W/app/robots.ts`, `W/app/sitemap.ts`, `W/lib/campaign/**`, `W/components/accountOriginCapture/`,
`W/lib/playNoindexHeaders.ts`, `W/lib/analytics/featureCatalog.ts`,
`G/lib/career/playoffFinishLabel.ts`, `S/constants/roundNames.ts` or `G/components/team/**`.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a working worktree, a green baseline, the font files

- [x] T001 In `.worktrees/red-133`, run `yarn install` (done once on 2026-11-28; run again if `yarn.lock` moved) and copy `.env` and `.env.development.local` from the main checkout; run the baseline `yarn workspace @endzone/website run test lib/analytics game/components/hq game/screens/dashboardScreen proxy.test.ts app/sitemap.test.ts app/ranking`, `yarn workspace @endzone/league run test src/services/career/deleteCareers.test.ts` and `yarn workspace @endzone/tools run test src/db/demoLeague src/db/rowLevelSecurity.test.ts`; record any failure that exists before any change
- [x] T002 [P] Download the seven static TTFs and the two `OFL.txt` files into `W/assets/fonts/oswald/` (`Oswald-Medium.ttf`, `Oswald-SemiBold.ttf`, `Oswald-Bold.ttf`, `OFL.txt`) and `W/assets/fonts/barlow/` (`Barlow-Regular.ttf`, `Barlow-Medium.ttf`, `Barlow-SemiBold.ttf`, `Barlow-Bold.ttf`, `OFL.txt`) with the `curl` commands of `quickstart.md` section 1; check each TTF is about 100 KB and starts with the bytes `00 01 00 00` (research R2)
- [x] T003 [P] In `W/next.config.ts`, add `outputFileTracingIncludes: { '/card/[cardId]/image/[format]': ['./assets/fonts/**/*'] }` to the returned config, beside `outputFileTracingRoot` (research R2)

**Checkpoint**: baseline known, fonts in place

---

## Phase 2: Foundational

**Purpose**: the shared city table and card text, the tables and migration, career deletion, the
league's reads, the image renderer and links, and the measurement definitions, which every story
uses

**⚠️ CRITICAL**: no user story work begins before this phase is green

### City-only table (FR-009)

- [x] T004 [P] Write `S/constants/cityOnlyTeams.test.ts`: `CITY_ONLY_TEAMS` has 32 keys, each a `team-…` id; every abbreviation is three capital letters and unique; `team-nyg` is New York `NYC`, `team-nyj` New Jersey `NJE`, `team-lar` Los Angeles `LAX`, `team-lac` Orange County `ORA`
- [x] T005 Create `S/constants/cityOnlyTeams.ts` exporting `CITY_ONLY_TEAMS: Record<string, { city: string; abbreviation: string }>` with the 32 `city` and `abbreviation` values moved word for word from `T/db/demoLeague/demoTeams.ts` (contracts/seasonCardText.md)
- [x] T006 In `T/db/demoLeague/demoTeams.ts`, take `city` and `abbreviation` from `CITY_ONLY_TEAMS` (`@endzone/shared/constants/cityOnlyTeams`) and keep `id`, `stadiumId`, `stadiumName` and `stadiumCity` as they are; `T/db/demoLeague/demoLeague.test.ts` and `applyDemoLeague.test.ts` pass unchanged

### Card text and id (FR-007, FR-010, FR-012)

- [x] T007 [P] Create `S/types/seasonCard.ts` with `SeasonCardFinish`, `SeasonCardFormat`, `SeasonCardFacts`, `SeasonCardLine` and `SeasonCardText` (data-model.md)
- [x] T008 [P] Write `S/utils/seasonCardId.test.ts`: `isSeasonCardId` accepts 22 characters of `[A-Za-z0-9_-]` and refuses 21, 23, `+`, `/`, `=`, a space and an empty string
- [x] T009 Create `S/utils/seasonCardId.ts` with `isSeasonCardId(value: string): boolean` (`/^[A-Za-z0-9_-]{22}$/`)
- [x] T010 Write `S/utils/seasonCardText.test.ts`: the six results of FR-010 word for word; `record` "12-4-1" and "10-7-0" (tie always shown); `pointsFor`, `pointsAgainst` and their labels; `ranking` "12º no ranking de técnicos" and `null` without a position; `season` "Temporada 2027"; `coach` "Técnico mestre_do_blitz"; `city` as given ("Orange County"); `headline`, `metaTitle` and `metaDescription` of contracts/seasonCardText.md; `footer` equal to the literal "Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times" and `site` "redzoneboss.com"; the `uppercase` flag of every line as in the contract's table
- [x] T011 Create `S/utils/seasonCardText.ts` exporting `seasonCardText(facts)`, `SEASON_CARD_FOOTER` and `SEASON_CARD_SITE`; T010 passes

### Tables and migration (Key Entities, FR-005, FR-006, FR-008)

- [x] T012 Write `D/schema/seasonCards.test.ts` on `createTestDatabase()`, with a career from SQL as in `D/schema/usersPolicy.test.ts`: a `season_cards` row inserts; a second row for the same `(career_id, season_id)` fails on `season_cards_career_season_unique`; `finish = 'lost'` fails on `season_cards_finish_check`; as `authenticated` with `request.jwt.claim.sub` set to the owner, `select` from `season_cards` and `season_card_creations` returns no row and an `insert` into either fails
- [x] T013 Create `D/schema/seasonCards.ts` (`seasonCards`, `seasonCardCreations`, columns, indexes and check of data-model.md, both `.enableRLS()`, foreign keys without cascade) and add `export * from './seasonCards';` to `D/schema/schema.ts`
- [x] T014 Run `yarn workspace @endzone/tools run db:generate --name season_cards`; read `supabase/migrations/<ts>_season_cards.sql`: two `CREATE TABLE`, `ENABLE ROW LEVEL SECURITY` on both, the foreign keys, the unique index, the three other indexes, the check, nothing else; commit with it the updated `supabase/migrations/meta/_journal.json` and the new `<ts>_snapshot.json`; run `yarn db:reset`, then T012, `yarn workspace @endzone/tools run test src/db/rowLevelSecurity.test.ts src/db/migrationFiles.test.ts` and `yarn workspace @endzone/tools run db:check-migrations origin/main`

### Career deletion (FR-023)

- [x] T015 In `L/services/career/deleteCareers.test.ts`, add `'season_cards'` to `CAREER_TABLES`; in `L/testing/careerWithEverythingForTest.ts`, insert one `season_cards` row by SQL for the career and its season (any unique 22-character id); see "leaves no row of the admin…" fail on the card that stays
- [x] T016 In `L/services/career/careerDeletion/deleteSeasonRows.ts`, delete `seasonCards` where `careerId` is in `scope.careerIds`; T015 passes, and "knows every table that points at what a career owns" stays green

### League reads (FR-005, FR-008)

- [x] T017 [P] Create `L/services/seasonCard/types.ts` with `SeasonCardRow`, `CreateSeasonCardInput`, `CreatedSeasonCard` and `SEASON_CARD_DAILY_LIMIT = 10` (data-model.md)
- [x] T018 Create `L/repositories/seasonCard/seasonCardRows.ts`: `lockAccount(tx, userId)` (`select id from users where id = ? for update`), `insertSeasonCard`, `selectSeasonCardById`, `selectSeasonCardByCareerSeason`, `countCreationsSince(tx, userId, since)`, `insertCreation(tx, userId, at)`, `deleteCreationsBefore(tx, userId, before)`, `deleteOwnedSeasonCard(db, cardId, userId)` returning whether a row went
- [x] T019 Create `L/services/seasonCard/readSeasonCard.ts` with `readSeasonCard(db, cardId)` and `readCareerSeasonCard(db, careerId, seasonId)`, each `SeasonCardRow | null`

### Image and links (FR-011 to FR-014, FR-019)

- [x] T020 [P] Write `W/lib/seasonCard/seasonCardLinks.test.ts`: `seasonCardPath`, `seasonCardImagePath` for both formats, `seasonCardShareQuery(2027)` is exactly `utm_source=card&utm_medium=share&utm_campaign=season-2027`, `seasonCardShareUrl('http://localhost:3000', id, 2027)`, `seasonCardPlayHref(true, 2027)` starts `/play?` and `(false, 2027)` starts `/?` with the same query, `seasonCardFileName` for both formats; and `readSeasonCardFormat` of `W/lib/seasonCard/seasonCardFormats.ts` answers `square`, `story` and `null` for `wide`, `SQUARE` and an empty string
- [x] T021 Create `W/lib/seasonCard/seasonCardLinks.ts` and `W/lib/seasonCard/seasonCardFormats.ts` (`SEASON_CARD_SIZES`, `readSeasonCardFormat`) per contracts/seasonCardText.md; T020 passes
- [x] T022 Write `W/lib/seasonCard/seasonCardImage/seasonCardImage.test.tsx`, walking the returned element tree (host elements only) for a champion ranked card in Orange County and a missed card without a position, in both formats: the root is 1080 wide and 1080 or 1920 high; the texts found are exactly the `seasonCardText` strings (no ranking text without a position); every `fontSize` is at least 36; `textTransform: 'uppercase'` exactly on the lines flagged `uppercase`; no `display: 'grid'`; every element with more than one child has `display: 'flex'`; `fontFamily` is only `Oswald` or `Barlow`; no `img` element; the footer text is the literal "Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times" followed by "redzoneboss.com"
- [x] T023 Create `W/lib/seasonCard/seasonCardImage/seasonCardImage.tsx`, `statsBlock.tsx`, `resultStyle.ts` and `types.ts`: plain functions returning host elements, following the artboard `SeasonCard` (research R3: flex row instead of grid, result size and accent per finish, padding and gap per format, the site palette); T022 passes
- [x] T024 Create `W/lib/seasonCard/seasonCardFonts.ts`: a memoised `loadSeasonCardFonts()` that reads the seven files with `readFile(join(process.cwd(), 'assets/fonts/…'))` and answers the `fonts` array of `ImageResponse` (names `Oswald` and `Barlow`, weights of research R2, style `normal`)
- [x] T025 Create `W/lib/seasonCard/renderSeasonCardImage.tsx`: `renderSeasonCardImage(facts, format)` builds the text, the tree and `new ImageResponse(tree, { ...SEASON_CARD_SIZES[format], fonts, headers: { 'cache-control': 'public, max-age=0, s-maxage=300', 'x-robots-tag': 'noindex' } })` (contracts/routes.md)

### Measurement definitions (Measurement, constitution VI)

- [x] T026 In `W/lib/analytics/eventProperties.ts`, add `SeasonCardShareMethod`, `SeasonCardPlace`, `card_shared` and `card_link_opened` to `BrowserEventProperties`, `card_generated` and `card_deleted` to `ServerEventProperties` (contracts/events.md)
- [x] T027 In `W/lib/analytics/eventCatalog.ts`, add the four entries with the descriptions of contracts/events.md and no `offDashboard`
- [x] T028 Write `W/lib/analytics/dashboards/acquisitionDashboard.test.ts`: the last three charts of `ACQUISITION_DASHBOARD` are `season_cards`, `season_cards_shared_by_method`, `season_card_to_account`; the first has the four series of contracts/dashboard.md, `dau` and the `is_owner` exact `false` filter on `card_link_opened`; the second breaks `card_shared` down by `method`; the funnel's steps are `card_link_opened` with `is_owner: false` then `account_created`, `funnelWindowInterval` 7 in days
- [x] T029 In `W/lib/analytics/dashboards/acquisitionDashboard.ts`, append the three charts of contracts/dashboard.md after `site_links_clicked`; T028 and `W/lib/analytics/catalogCoverage.test.ts` pass
- [x] T030 Run `yarn workspace @endzone/website run test lib/analytics/dashboards/existingDashboards.test.ts -u`; check with `git diff` that `W/lib/analytics/dashboards/__snapshots__/existingDashboards.test.ts.snap` only adds the three charts at the end of `acquisition` and changes no other line; then run `yarn workspace @endzone/website run test lib/analytics`

**Checkpoint**: shared, database, `deleteCareers`, demo league, image tree, links and analytics
tests green; the migration applies on `yarn db:reset`

---

## Phase 3: User Story 1 - The coach makes a card when the season ends and shares it (Priority: P1) 🎯 MVP

**Goal**: on a completed season, the Central offers "Create card"; the coach creates it, sees the
square card, downloads both sizes and copies the tracked link

**Independent Test**: on a career whose season is complete, create the card from the Central,
download both sizes and copy the link; a server test reads the stored card and
`serverEventsForTest('card_generated')`; a browser test with a mocked `trackEvent` checks
`card_shared`

### Tests for User Story 1 (write first, see them fail)

- [x] T031 [P] [US1] Write `L/services/seasonCard/createSeasonCard.test.ts` on `createTestDatabase()` with `careerSeasonForTest(db, 'team-lac')`, the season completed and its `team_stats` set (12-4-1, 410 for, 320 against, `champion`): the stored row holds the username, 2026, the record, the points, `champion`, "Orange County", no position and a 22-character id; a `team_stats` row with `playoff_finish` null gives `missed`; a `career_game_points` row for the coach gives `ranking_position` 1; a season not `completed` throws the 409 "The season is not over yet" and stores nothing; a second call answers the same card with `created: false`; two calls in `Promise.all` leave one row; ten creations with a delete after each leave the 11th refused with "Too many cards today. Try again tomorrow." and no row; with `now` 25 hours later the next creation passes and the older creation rows are gone; a season of another career is refused (FR-002, FR-005 to FR-008)
- [x] T032 [P] [US1] Write `G/server/actions/seasonCard/createSeasonCard.test.ts` with `teamPlayerForTest`: before the season completes, `{ ok: false, error: 'not_allowed', message: 'The season is not over yet' }` and no `card_generated`; once complete, `{ ok: true, data: { id, year: 2026 } }`, one `season_cards` row and `serverEventsForTest('card_generated')` equal to `[{ person: player, event: 'card_generated', properties: { card_id: id, year: 2026, finish: <the row's finish>, ranked: false } }]`; a second call answers the same id and sends nothing more; with ten creation rows in the last day, the answer carries "Too many cards today. Try again tomorrow." and nothing is stored or sent; signed out, `not_signed_in`
- [x] T033 [P] [US1] Write `G/server/data/seasonCard/getOwnSeasonCard.test.ts`: `null` before a card; `{ id, year }` after; another player's card for their own career is never returned
- [x] T034 [P] [US1] Write `G/server/seasonCard/answerSeasonCardImage.test.ts` on PGlite with a stored card: `square` answers 200, `content-type` `image/png`, IHDR width and height (bytes 16 to 23) 1080×1080, under 1 MB, `cache-control` `public, max-age=0, s-maxage=300`, `x-robots-tag` `noindex`; `story` the same at 1080×1920; an unknown well-formed id, a malformed id and the format `wide` each answer 404 with an empty body and `cache-control` `no-store` (FR-026)
- [x] T035 [P] [US1] Write `W/app/card/[cardId]/image/[format]/route.test.ts` with `@game/server/seasonCard/answerSeasonCardImage` mocked: `GET` passes the awaited `cardId` and `format` and returns the mocked response as is
- [x] T036 [P] [US1] Write `G/hooks/useSeasonCardShare/useSeasonCardShare.test.ts`: `shareUrl` is `window.location.origin` + `/card/<id>?utm_source=card&utm_medium=share&utm_campaign=season-2026`; `copyLink()` with a resolving `navigator.clipboard.writeText` answers `'copied'` and calls `trackEvent('card_shared', { card_id, method: 'copy_link', format: null, place })`; with a rejecting one answers `'refused'` and calls nothing; `trackDownload('story')` calls `trackEvent('card_shared', { card_id, method: 'download', format: 'story', place })`
- [x] T037 [P] [US1] Write `G/components/seasonCard/cardShareControls/cardShareControls.test.tsx`: two links with `href` `/card/<id>/image/square` and `/image/story` and `download` names from `seasonCardFileName`; a click on each sends `card_shared` `download` with its format; "Copy link" with a resolving clipboard shows the `copied` label; with a rejecting one shows a read-only field holding the link, focused and selected, and sends nothing (US1 scenarios 3 to 5)
- [x] T038 [P] [US1] Write `G/components/hq/weekGameCard/components/seasonCompleteView/components/seasonShareSection/seasonShareSection.test.tsx` with `@game/server/actions/seasonCard/createSeasonCard` mocked: without a card, "Share your season", "The card shows your username and is public to anyone with its link." and "Create card"; a click calls the action once and disables the button while it runs; a refusal shows its message in an alert and keeps "Create card"; with a card, the preview `img` with `src` `/card/<id>/image/square`, the shortened link, "Download square", "Download stories", "Copy link", and no "Create card" (US1 scenarios 1, 2, 6)
- [x] T039 [P] [US1] In `G/screens/dashboardScreen/dashboardScreen.test.tsx`, with a season-complete snapshot: `seasonCard={{ id, year }}` shows the card's preview in the week card; `seasonCard={null}` shows "Create card"; a snapshot not complete shows neither

### Implementation for User Story 1

- [x] T040 [US1] Create `L/services/seasonCard/newSeasonCardId.ts`: `randomBytes(16).toString('base64url')` from `node:crypto` (research R7)
- [x] T041 [US1] Create `L/services/seasonCard/readSeasonCardFacts.ts`: the completed season of the career (else `ApiError('The season is not over yet', 409)`), its `team_stats` row for the team, `finish = playoff_finish ?? 'missed'`, `city` from `CITY_ONLY_TEAMS`, `rankingPosition` from `loadRankingBoards(db, userId, now).me?.career?.position ?? null` (research R14); it reads no team name, abbreviation, logo or colour
- [x] T042 [US1] Create `L/services/seasonCard/createSeasonCard.ts` per contracts/actions.md (existing card first, facts, then one transaction: lock the account, read again, count, refuse at the limit with `ApiError('Too many cards today. Try again tomorrow.', 429)`, insert card and creation row, delete creation rows older than 24 hours); T031 passes
- [x] T043 [US1] Create `G/server/data/seasonCard/types.ts` (`OwnSeasonCard`, `PublicSeasonCard`) and `G/server/data/seasonCard/getOwnSeasonCard.ts` (`readCareerSeasonCard` for `player.career.id` and `player.career.seasonId`); T033 passes
- [x] T044 [US1] Create `G/server/actions/seasonCard/createSeasonCard.ts` (`'use server'`, `playerAction(z.object({}), …, { name: 'createSeasonCard' })`, `ActionRefusal('not_allowed', 'Choose a team first')` without a career, `captureServerEvent(player, 'card_generated', …)` only when `created`); T032 passes
- [x] T045 [US1] Create `G/server/data/seasonCard/readPublicSeasonCard.ts`: `null` for a malformed id without a read, else the card as `PublicSeasonCard`
- [x] T046 [US1] Create `G/server/seasonCard/answerSeasonCardImage.ts`: `readSeasonCardFormat`, `readPublicSeasonCard`, then `renderSeasonCardImage(card.facts, format)` or `new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } })`; T034 passes
- [x] T047 [US1] Create `W/app/card/[cardId]/image/[format]/route.ts` (`GET` awaiting `params`, returning `answerSeasonCardImage(cardId, format)`); T035 passes
- [x] T048 [US1] Create `G/hooks/useSeasonCardShare/useSeasonCardShare.ts` with `shareUrl`, `copyLink` and `trackDownload` (contracts/components.md); T036 passes
- [x] T049 [US1] Create `G/components/seasonCard/cardShareControls/cardShareControls.tsx` and `types.ts`; T037 passes
- [x] T050 [US1] Create `G/components/hq/weekGameCard/components/seasonCompleteView/components/seasonShareSection/seasonShareSection.tsx` and `types.ts`, following the artboard `CentralSeasonCard` (desktop row with a 220 px preview, phone column with the preview full width of the block) and contracts/components.md's English copy; T038 passes
- [x] T051 [US1] In `G/components/hq/weekGameCard/components/seasonCompleteView/seasonCompleteView.tsx` and `types.ts`, add `seasonCard?: OwnSeasonCard | null` and render `SeasonShareSection` between the run line block and `StartSeasonAction` when it is not `undefined`
- [x] T052 [US1] Pass `seasonCard` through `G/components/hq/weekGameCard/weekGameCard.tsx` and `types.ts`, `G/components/hq/hqPage/components/hqContent/hqContent.tsx` and `types.ts`, `G/components/hq/hqPage/hqPage.tsx` and `types.ts`, `G/screens/dashboardScreen/dashboardScreen.tsx` and `types.ts`; T039 passes
- [x] T053 [US1] In `W/app/play/dashboard/page.tsx`, read `getOwnSeasonCard(player)` when `hub?.season?.status === 'completed'` (beside the bracket) and pass it to `DashboardScreen`; run the US1 tests and `yarn workspace @endzone/website run test game/components/hq game/screens/dashboardScreen`

**Checkpoint**: on a completed season the Central creates the card, previews it, downloads both
sizes and copies the link; stop here for the mid-build preview against the artboards

---

## Phase 4: User Story 2 - A friend opens the link and is invited to play (Priority: P1)

**Goal**: a public page at `/card/<id>` shows the card, a line, "Jogar" and the footer, with Open
Graph tags, a real 404 for unknown ids and `card_link_opened`

**Independent Test**: request the card page without a session and check its status, its Open
Graph tags, its text and where "Jogar" leads; a browser test checks `card_link_opened`

### Tests for User Story 2 (write first, see them fail)

- [x] T054 [P] [US2] In `W/proxy.test.ts`, with `@game/server/data/seasonCard/seasonCardExists` mocked: the matcher is `['/play', '/play/:path*', '/admin', '/admin/:path*', '/card/:cardId']`; `/card/<live id>` passes (`x-middleware-next`) while the game is closed and without a session; `/card/<unknown id>` and `/card/not-an-id` rewrite to `http://localhost:3000/404` with status 404; the existence check is not called for a malformed id; the `/play` and `/admin` cases keep passing
- [x] T055 [P] [US2] Write `G/server/data/seasonCard/publicSeasonCard.test.ts` on PGlite: `readPublicSeasonCard` answers the stored facts and `ownerId` for a live card, `null` for an unknown id and for a malformed one; `seasonCardExists` answers `true` and `false` likewise
- [x] T056 [P] [US2] Write `W/app/card/layout.test.tsx` as `W/app/ranking/layout.test.tsx`: `AccountOriginCapture` is mounted once and `PostHogProvider` wraps the children (US2 scenario 6, FR-015)
- [x] T057 [P] [US2] Write `W/app/card/[cardId]/page.test.tsx` with `readPublicSeasonCard`, `readSessionUserId` and `isGameOpen` mocked and `next/navigation`'s `notFound` throwing: `generateMetadata` answers the title, description, `alternates.canonical`, `robots` `{ index: false, follow: false }`, `openGraph.url` `https://redzoneboss.com/card/<id>` with no `utm_`, `openGraph.images` `[{ url: '/card/<id>/image/square', width: 1080, height: 1080, type: 'image/png', alt }]` and `twitter.card` `summary_large_image` (US2 scenario 2); the page rendered with `renderToStaticMarkup` for a visitor holds the square image, the headline, "Jogar" with `href` `/play?utm_source=card&utm_medium=share&utm_campaign=season-2026` when open and `/?utm_source=card&…` when closed, the footer sentence and a link to `/privacy`, and neither the owner's account id nor `@example.test` (US2 scenarios 1, 3 to 5); an unknown card calls `notFound` in both
- [x] T058 [P] [US2] Write `W/components/seasonCardPage/components/cardOpenedEvent/cardOpenedEvent.test.tsx` (jsdom): mounted with `{ cardId, isOwner: false, signedIn: false }` it calls `trackEvent('card_link_opened', { card_id, is_owner: false, signed_in: false })` once, still once after a re-render and under `StrictMode`; with `isOwner: true, signedIn: true` it sends those values (US2 scenario 7)

### Implementation for User Story 2

- [x] T059 [US2] Create `G/server/data/seasonCard/seasonCardExists.ts` (`false` for a malformed id without a read, else one primary-key `select`); T055 passes
- [x] T060 [US2] In `W/proxy.ts`, add `'/card/:cardId'` to the matcher and answer a card path before the game's gate: `next()` when `isSeasonCardId` and `seasonCardExists`, else `NextResponse.rewrite(new URL('/404', request.url), { status: 404 })` (research R6); T054 passes
- [x] T061 [US2] Create `W/app/card/layout.tsx` (`AccountOriginCapture`, `PostHogProvider` with `PostHogPageView` in `Suspense`, `SiteShell`, the children in `Suspense`); T056 passes
- [x] T062 [US2] Create `W/components/seasonCardPage/components/cardOpenedEvent/cardOpenedEvent.tsx` (`'use client'`, a ref guard, renders `null`); T058 passes
- [x] T063 [US2] Create `W/components/seasonCardPage/seasonCardPage.tsx` and `types.ts`: the visitor view of the artboard `SeasonCardPageView` with the site's `Wordmark`, the image, the eyebrow, the headline, the lede, "Jogar" (`siteButtonVariants({ tone: 'red' })`), the footer with "Política de privacidade" → `/privacy`, and `CardOpenedEvent`; no prop carries the account id
- [x] T064 [US2] Create `W/app/card/[cardId]/page.tsx` with `generateMetadata` and the page (contracts/routes.md, research R15): `readPublicSeasonCard`, `readSessionUserId`, `isGameOpen`, `seasonCardText`, `seasonCardPlayHref`; `notFound()` for no card; `isOwner` and `signedIn` computed on the server; T057 passes

**Checkpoint**: a visitor opens a live card's page with its preview tags; unknown and deleted ids
get a real 404

---

## Phase 5: User Story 3 - The coach deletes a card (Priority: P1)

**Goal**: the owner deletes a card from the Central or its page; the page and both images answer
404 and the card can be made again with a new id

**Independent Test**: a server test creates and deletes a card, then requests its page and both
images: each answers 404, and the row is gone

### Tests for User Story 3 (write first, see them fail)

- [x] T065 [P] [US3] Write `L/services/seasonCard/deleteSeasonCard.test.ts`: the owner's delete answers `true` and the row is gone; another user's answers `false` and the row stays; the creation rows are untouched; a card created again after the delete has another id
- [x] T066 [P] [US3] Write `G/server/actions/seasonCard/deleteSeasonCard.test.ts` (FR-027): after `createSeasonCard`, `deleteSeasonCard({ cardId, place: 'central' })` answers `{ ok: true, data: { deleted: true } }`, the row is gone, `readPublicSeasonCard` answers `null`, `seasonCardExists` `false`, `answerSeasonCardImage` 404 for `square` and `story`, and `serverEventsForTest('card_deleted')` equals `[{ person: player, event: 'card_deleted', properties: { card_id, place: 'central' } }]`; another signed-in account (`signUpForTest` with another team, then `playerForTest`) gets `{ ok: false, error: 'not_allowed', message: 'This card is not yours' }`, the card stays and nothing is sent; a malformed id gets `invalid_input`; a dismissed coach (`dismissCareerForTest`) may delete; after creating again, the old id's image still answers 404 (US3 scenarios 1, 2, 4, 5)
- [x] T067 [P] [US3] Write `G/components/seasonCard/deleteCardDialog/deleteCardDialog.test.tsx`: open, it shows the given title, body, cancel and confirm labels; "Cancel" calls `onOpenChange(false)` and not `onConfirm`; the confirm button calls `onConfirm` and is disabled while `isDeleting`; a `failure` shows in an alert
- [x] T068 [P] [US3] In `seasonShareSection.test.tsx`, with `@game/server/actions/seasonCard/deleteSeasonCard` mocked: "Delete card" opens "Delete this card?" with the artboard's body; Cancel keeps the card; confirming calls `deleteSeasonCard({ cardId, place: 'central' })` once; a refusal shows its message
- [x] T069 [P] [US3] Write `W/components/seasonCardPage/components/ownerControls/ownerControls.test.tsx` (jsdom), with the action and `trackEvent` mocked: "SÓ VOCÊ VÊ ISTO", "Baixar quadrado", "Baixar stories", "Copiar link", "Apagar card"; a download and a copy send `card_shared` with `place: 'card_page'`; "Apagar card" opens "Apagar este card?" and confirming calls `deleteSeasonCard({ cardId, place: 'card_page' })`
- [x] T070 [P] [US3] In `W/app/card/[cardId]/page.test.tsx`: signed in as the card's owner, the HTML holds "Você entrou como <username>", "SÓ VOCÊ VÊ ISTO" and "Apagar card"; signed in as another account and as a visitor, none of them (US3 scenario 3, FR-018)

### Implementation for User Story 3

- [x] T071 [US3] Create `L/services/seasonCard/deleteSeasonCard.ts` (`deleteOwnedSeasonCard`, answers whether a row went); T065 passes
- [x] T072 [US3] Create `G/server/actions/seasonCard/deleteSeasonCard.ts` (`'use server'`, the schema of contracts/actions.md with `isSeasonCardId`, `ActionRefusal('not_allowed', 'This card is not yours')` on `false`, `captureServerEvent(player, 'card_deleted', { card_id, place })`, options `{ name: 'deleteSeasonCard', allowDismissed: true }`); in `G/server/actions/types.ts` change the `allowDismissed` doc line to "True for an action a dismissed coach may take: accepting a job offer, deleting a season card" (research R22); T066 passes
- [x] T073 [US3] Add `deleteCard` and `isDeleting` to `G/hooks/useSeasonCardShare/useSeasonCardShare.ts` (calls `deleteSeasonCard({ cardId, place })`); extend `useSeasonCardShare.test.ts` for them
- [x] T074 [US3] Create `G/components/seasonCard/deleteCardDialog/deleteCardDialog.tsx` and `types.ts` on `G/components/ui/dialog/dialog.tsx`; T067 passes
- [x] T075 [US3] In `seasonShareSection.tsx`, add "Delete card" and `DeleteCardDialog` with the English copy (artboard "CONFIRMAR EXCLUSÃO"); T068 passes
- [x] T076 [US3] Create `W/components/seasonCardPage/components/ownerControls/ownerControls.tsx` and `types.ts` (`'use client'`, `CardShareControls` and `DeleteCardDialog` with the Portuguese copy of contracts/components.md); T069 passes
- [x] T077 [US3] In `W/components/seasonCardPage/seasonCardPage.tsx` and `types.ts`, show "Você entrou como <username>" in the header and `OwnerControls` when `isOwner` (artboard `SeasonCardPage`, "DONO DO CARD"); T070 passes

**Checkpoint**: delete from the Central and from the page; every address of a deleted card answers
404

---

## Phase 6: User Story 4 - The card carries no third-party mark (Priority: P1)

**Goal**: whatever the team and the result, no nickname, abbreviation, "NFL", "AFC", "NFC" or
"Super Bowl" outside the fixed footer, and no logo, colour or player in the card's code

**Independent Test**: a test renders the card's text for every team and every finish and checks it
against the forbidden list; a test reads the card's code and checks it imports no logo, no team
colour and no nickname

### Tests for User Story 4 (write first; they guard code already written)

- [x] T078 [P] [US4] **Waits for the owner's answer to plan Q1.** Write `T/db/demoLeague/seasonCardMarks.test.ts`: the forbidden list is `readRealMarks().teams`' 32 `name` and 32 `abbreviation` plus "NFL", "AFC", "NFC", "Super Bowl"; for each of the 32 keys of `CITY_ONLY_TEAMS` × the six finishes × position 12 or `null` (username `mestre_do_blitz`), every `SeasonCardText` field but `footer`, each line as drawn (uppercased when flagged), plus `headline`, `metaTitle` and `metaDescription`, holds no forbidden name as a whole word, with the matching rule the owner chose (proposed: abbreviations case-sensitive, the rest case-insensitive); and `footer` equals the literal sentence (FR-024, SC-002)
- [x] T079 [P] [US4] Write `W/lib/seasonCard/seasonCardCode.test.ts`: read every non-test source file under `W/lib/seasonCard/`, `W/components/seasonCardPage/`, `W/app/card/`, `G/components/seasonCard/`, `G/components/hq/weekGameCard/components/seasonCompleteView/components/seasonShareSection/`, `G/server/seasonCard/`, `G/server/data/seasonCard/`, `G/server/actions/seasonCard/`, `S/utils/seasonCardText.ts`, `packages/league/src/services/seasonCard/` and `packages/league/src/repositories/seasonCard/` (paths from `process.cwd()`); none matches `TeamMark`, `teamMark`, `teamLogos`, `teamFullName`, `logoUrl`, `primaryColor`, `secondaryColor`, `teams.name`, `team.name` or `teams.abbreviation` (FR-025)
- [x] T080 [US4] Run T078 and T079; a finding is fixed in the card's code, never by loosening the test; record both in the revert check (quickstart section 2)

**Checkpoint**: 0 forbidden names across 32 teams × 6 finishes × 2; no mark in the card's code

---

## Phase 7: User Story 5 - The owner reads whether cards bring people in (Priority: P2)

**Goal**: the acquisition dashboard shows cards created, shared by method, opened by visitors and
the funnel to an account

**Independent Test**: the catalog and chart tests pass with the new charts declared

- [x] T081 [US5] Run `yarn workspace @endzone/website run analytics:dashboards` and check "Redzone · Aquisição" lists "Cards da temporada", "Cards compartilhados por método" and "Do card à conta" with the queries of contracts/dashboard.md; run `yarn workspace @endzone/website run test lib/analytics` (US5 scenario 1)
- [ ] T082 [US5] Note in the pull request that the merge changes the analytics, so `/finish-issue RED-133` runs `/sync-dashboards` (US5 scenario 2), and that the Aquisição snapshot changed on purpose (T030)

**Checkpoint**: four card events charted; dashboards ready to sync after the merge

---

## Phase 8: Polish & Cross-Cutting Concerns

- [x] T083 [P] Check the size limits on every new or changed file (`wc -l`): components 200, hooks 100, services 150, utils 100, types 150, tests 300; split any file over its limit
- [x] T084 [P] Read the diff's comments: none narrates a change or cites an FR, task or issue; only non-obvious whys (the 404 in the proxy, the CDN window, the fonts' path)
- [x] T085 Revert check (constitution II): for each row of `quickstart.md` section 2, break the behaviour, run its test, see it fail with the symptom, restore it, see it pass; record the failing test names for the pull request
- [ ] T086 Full suites and gates: `yarn workspace @endzone/shared run test`, `yarn workspace @endzone/database run test`, `yarn workspace @endzone/league run test`, `yarn workspace @endzone/tools run test`, `yarn workspace @endzone/website run test`, `yarn typecheck`, `yarn lint`, `yarn lint:arch`, `yarn prettier --check .`
- [ ] T087 Run `quickstart.md` section 3 in the Orca browser against the running dev server of this worktree, steps 1 to 15, recording pass or fail with a screenshot beside each artboard named there
- [ ] T088 Prototype parity: compare the build with the artboards `SeasonCard`, `SeasonCardSemis`, `SeasonCardMissed`, `SeasonCardStory`, `SeasonCardPage`, `SeasonCardPagePhone`, `CentralSeasonCardDesktop` and `CentralSeasonCardPhone` at their sizes; list every deviation as intended (grid drawn as flex, Barlow instead of Geist on the page, the `Wordmark` SVG in the page header, plan Q2's preview width) or a gap to fix
- [ ] T089 Fill the pull request from `.github/PULL_REQUEST_TEMPLATE.md`, titled `RED-133: Card compartilhável de fim de temporada com link rastreado`: What changed, How it was tested (suites, revert check, quickstart evidence), Migrations (`<ts>_season_cards.sql`, new tables only, RLS on); list the owner's answers to plan Q1 to Q3 and the after-merge steps of `quickstart.md` section 4

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none
- **Foundational (Phase 2)**: after Setup; blocks every story. T005 before T006; T007 before T010
  and T017; T013 before T014; T014 before T015 and T018; T021 and T011 before T022; T023 and T024
  before T025; T026 before T027; T027 before T029; T029 before T030
- **US1 (Phase 3)**: after Foundational
- **US2 (Phase 4)**: after Foundational; T064 reuses US1's `readPublicSeasonCard` (T045). Without
  US1, write T045 first in this phase
- **US3 (Phase 5)**: after US1 (the Central's section and the create action) and US2 (the page)
- **US4 (Phase 6)**: T079 after US1 to US3 (it reads their files); T078 after Foundational and the
  owner's answer to plan Q1
- **US5 (Phase 7)**: after Foundational (T026 to T030)
- **Polish (Phase 8)**: after every story

### Within each story

- Tests first, seen failing; then league services, then server code, then components, then wiring
- A story's checkpoint passes before the next story starts

### Parallel opportunities

- T002 and T003
- T004, T007, T008, T017 and T020 once Setup is done
- Every task marked [P] inside a story's test block
- US2's tests (T054 to T058) while US1's implementation runs, once Foundational is green
- T083 and T084

## Parallel Example: User Story 1

```bash
Task: "Write L/services/seasonCard/createSeasonCard.test.ts"
Task: "Write G/server/actions/seasonCard/createSeasonCard.test.ts"
Task: "Write G/server/seasonCard/answerSeasonCardImage.test.ts"
Task: "Write G/components/seasonCard/cardShareControls/cardShareControls.test.tsx"
Task: "Write seasonShareSection.test.tsx"
```

## Implementation Strategy

### MVP first

1. Setup and Foundational
2. US1: the Central creates, previews, downloads and copies
3. Stop for the mid-build preview: screenshots of the Central's block and both images next to the
   artboards, and the owner's answers to plan Q1 to Q3
4. US2, US3, US4, US5, Polish

### Notes

- [P] tasks touch different files and depend on nothing unfinished
- Verify each test fails before its code exists
- Commit only when the owner asks

## Revert check evidence (T085, 2026-11-28)

Each behaviour was broken in the source, its test run, the first failing line kept, and the file
restored byte for byte (hash checked). After the run every test passes again.

| #   | Behaviour removed                       | Result     | First failing line                                                                                                   |
| --- | --------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------- |
| 01  | result says Super Bowl                  | fails      | × the season card's text > names no real team, abbreviation or league for team-buf, whatever the result              |
| 02  | city from teams name                    | fails      | × creating a season card > freezes the season's facts under an unguessable id, the team by its city only             |
| 03  | image imports TeamMark                  | fails      | × the season card's code > reads no team logo, nickname, abbreviation or colour                                      |
| 04  | footer loses ou seus times              | fails      | × season card text > keeps the fixed footer and the site address word for word                                       |
| 05  | a text at 32 px                         | fails      | × the season card image for a ranked champion, square > draws no text under 36 px                                    |
| 06  | story height 1080                       | fails      | × the season card's image > draws the story card as a PNG the CDN keeps a few minutes                                |
| 07  | wide falls back to square               | fails      | × the season card's image > answers an empty, uncached 404 for an unknown format                                     |
| 08  | delete ignores user_id                  | fails      | × deleting a season card > refuses another account's delete and keeps the card                                       |
| 09  | deleteSeasonRows keeps season_cards     | fails      | × deleteCareers > leaves no row of the admin and changes nothing else, by count and by row                           |
| 10  | account lock dropped                    | **passes** | (none: still passes)                                                                                                 |
| 10  | lock and in-transaction re-read dropped | fails      | × creating a season card > makes one card from two requests at once                                                  |
| 11  | count from season_cards                 | fails      | × creating a season card > refuses the 11th creation in 24 hours even after deletions, and allows it a day later     |
| 12  | ranking always null                     | fails      | × creating a season card > keeps the coach's position on the career board                                            |
| 13  | card_generated for existing card        | fails      | × creating the season card from the Central > answers the same card again and sends nothing more                     |
| 14  | proxy lets unknown card through         | fails      | × proxy > a season card's page > answers an unknown card with a true 404                                             |
| 15  | proxy gates card by flag                | fails      | × proxy > a season card's page > opens a live card without a session while the game is closed                        |
| 16  | robots dropped                          | fails      | × a season card's preview tags > describe the card for a link preview and keep the page out of search                |
| 17  | og:url with query                       | fails      | × a season card's preview tags > describe the card for a link preview and keep the page out of search                |
| 18  | owner id reaches the HTML               | fails      | × a season card's page for a visitor > shows the card, its line and the invitation to play                           |
| 19  | owner controls for any signed-in coach  | fails      | × a season card's page for its owner > shows another coach none of them                                              |
| 20  | Jogar ignores the flag                  | fails      | × a season card's page for a visitor > sends "Jogar" to the home while the game is closed, with the same tags        |
| 21  | AccountOriginCapture removed            | fails      | × the season card layout > keeps the first visit's origin of a visitor who lands on a card                           |
| 22  | card_link_opened on every effect        | fails      | × counting a season card's opening > counts once under React's development double effect                             |
| 23  | card_shared when the clipboard refuses  | fails      | × the card share controls > shows the link selected for copying by hand when the clipboard refuses, counting nothing |
| 24  | section ignores an existing card        | fails      | × sharing the season from the Central > shows the card with its link and the ways to share it                        |
| 25  | seasonCard not passed to the Central    | fails      | × the season over > shows the season's card the page read in the week card                                           |
| 26  | a card chart removed                    | fails      | × the event catalog and the dashboards > shows every event on a dashboard chart, or says why it stays off            |
| 27  | split city lost                         | fails      | × city-only teams > splits the two cities that hold two franchises                                                   |
| 28  | id shape too loose                      | fails      | × season card id > refuses 21 characters                                                                             |
| 29  | unique index missing from the migration | fails      | × season card tables > keeps one card per career season                                                              |
| 30  | RLS missing from the migration          | fails      | × season card tables > shows the data API no card and no creation, even to their owner                               |
| 31  | file name suffix                        | fails      | × season card links > names the downloaded files by season and format                                                |
| 32  | own card never read                     | fails      | × reading the coach's own season card > answers nothing before the card and the card once made                       |
| 33  | route swaps id and format               | fails      | × the season card image route > answers the card's image for the id and the format in the address                    |
| 34  | exists answers true                     | fails      | × a season card's public reads > answers nothing for an unknown id                                                   |
| 35  | confirm enabled while deleting          | fails      | × the delete card confirmation > holds the confirm button while deleting and shows a failure                         |
| 36  | page controls count as central          | fails      | × the card owner's controls on the card's page > counts the shares as made from the card's page                      |
| 37  | isDeleting never set                    | fails      | × sharing a season card > deletes the card from where the coach is, holding while it runs                            |
| 38  | dismissed coach cannot delete           | fails      | × deleting the season card > lets a dismissed coach delete                                                           |
| 39  | create button not held while creating   | fails      | × sharing the season from the Central > creates the card once, the button held while it runs                         |
| 40  | image cache header lost                 | fails      | × the season card's image > draws the square card as a PNG the CDN keeps a few minutes                               |

Row 10a: with the account lock alone removed, "makes one card from two requests at once" still
passes. PGlite has one connection, so the two transactions run one after the other and the
re-read inside the second finds the first card. Removing the lock and that re-read (10b) fails on
`season_cards_career_season_unique`. The lock is only provable on a real Postgres with two
connections; not tested here.

## Not run in this build (needs the owner)

- `yarn db:reset` (T014) and the whole of `quickstart.md` section 3 (T087): not run, needs the
  owner (shared local stack). The migration was checked on PGlite (T012,
  `rowLevelSecurity.test.ts`, `migrationFiles.test.ts`) and against `findMigrationProblems` (no
  problem); `db:check-migrations origin/main` only sees committed files, so it reported 0 new
  migrations before the commit.
- T086's full suites: left to `yarn ci:local`; targeted tests, `yarn typecheck`, `yarn lint` and
  Prettier were run.
- T082 and T089 (pull request text) and the mid-build preview: for the owner.

## Revert check after the review (2026-11-28)

The review's fixes, each broken the same way and restored byte for byte. The tests that covered
two files were split: row 34 now runs as row 56 (`seasonCardExists.test.ts`), and the formats part
of `seasonCardLinks.test.ts` as row 58 (`seasonCardFormats.test.ts`).

| #   | Behaviour removed                             | Result | First failing line                                                                                                                     |
| --- | --------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| 41  | delete gated by the flag and fast-forward     | fails  | × deleting the season card > lets the owner delete while the game is closed to them                                                    |
| 42  | card made without a chosen username           | fails  | × creating the season card from the Central > refuses until the coach has chosen a username, pointing to where to choose it            |
| 43  | no link to choose the username                | fails  | × sharing the season from the Central > sends a coach without a chosen username to choose it                                           |
| 44  | page dialog in the game's theme               | fails  | × the card owner's controls on the card's page > draws the confirmation in the site's dark colours and fonts, outside the page's shell |
| 45  | English refusal on the page                   | fails  | × the card owner's controls on the card's page > says a refusal in Portuguese                                                          |
| 46  | image query not redirected                    | fails  | × the season card image route > sends an address with a query to the clean one, so the CDN keeps one copy per image                    |
| 47  | no time limit on the read                     | fails  | × settleWithin > answers null once the time is up                                                                                      |
| 48  | proxy 404s a read that timed out              | fails  | × proxy > a season card's page > lets the page answer when the card's read does not finish in time                                     |
| 49  | no X-Robots-Tag on card pages                 | fails  | × proxy > a season card's page > keeps the page out of search results, like its robots tag                                             |
| 50  | page renders what the read carried            | fails  | × a season card's page for a visitor > shows the card, its line and the invitation to play                                             |
| 51  | creation always refused (precondition)        | fails  | × reading the coach's own season card > answers nothing before the card and the card once made                                         |
| 52  | team schema imported under another name       | fails  | × the season card's code > imports nothing that holds a team name or mark                                                              |
| 53  | city table key not a seeded team              | fails  | × the season card's text > has a city-only name for exactly the seeded teams                                                           |
| 54  | result line height back to 0.98               | fails  | × the season card image for a ranked champion, square > leaves room over the result's second line for an accent such as CONFERÊNCIA's  |
| 55  | failed font load kept                         | fails  | × the season card's fonts > tries the files again after a failed load, then keeps them                                                 |
| 56  | exists check answers true (split test)        | fails  | × checking a season card exists, for the proxy > answers false for an unknown id                                                       |
| 57  | public read ignores the id shape (split test) | fails  | × reading a season card for its public page > answers nothing for a malformed id                                                       |
| 58  | story size wrong (split test)                 | fails  | × season card formats > draws the feed card square and the stories card tall                                                           |

Not covered by a test: `readPublicSeasonCard` is wrapped in React's `cache()`, which shares one read
between `generateMetadata` and the page within a request. `cache()` only memoises inside a React
server request, which Vitest does not run, so removing it changes no test. Row 10a (the account
lock on PGlite) stays a documented limit.
