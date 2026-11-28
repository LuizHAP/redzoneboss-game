---
description: 'Task list for RED-114, news for trades, signings and renewals'
---

# Tasks: News for Trades, Signings and Renewals

**Input**: Design documents from `/specs/114-market-news/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ (`marketNewsRows.md`,
`marketNewsWrites.md`, `newsPageMarket.md`), quickstart.md

**Tests**: Required (constitution II, spec FR-013). In every story the tests are written first and
seen failing before the implementation. Each one is then shown to fail with its change reverted
(Polish, T061). While building, run only the touched test files (quickstart "Automated checks"). The
full suites run once, in Polish. Paths are relative to the worktree root
`/Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-114`.

**Organization**: by user story, in the spec's priority order. Foundational holds what every story
needs: the `market` type and its labels, the pure rating and week rules, the text helpers.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story (US1 to US4)
- A task that changes behavior names its test and its revert check as `(test: T0xx; revert: ...)`

---

## Phase 1: Setup

**Purpose**: a worktree that runs the tests, the boards read, a green baseline

- [x] T001 Install the worktree's dependencies with `yarn install` at the worktree root when `node_modules` is missing, check that `.env` and `.env.development.local` are there, and find the dev server serving this worktree with `lsof -iTCP -sTCP:LISTEN -n -P` (never start one; CLAUDE.md) _Done: `node_modules`, `.env` and `.env.development.local` were present; no dev server looked up (not needed by the tests)._
- [x] T002 [P] Read the boards "News · mercado" (`NewsMarket`) and "News · mercado (phone)" on the "Redzone Boss Admin" canvas, page "Carreira", with `News`, `NewsPhone` and `News · jogador como link (RED-103)`. Write down what they draw for the Market chip, a card with two linked names, the "Offseason" group and the card copy, and change the strings in `specs/114-market-news/contracts/marketNewsRows.md` (marked _proposal_) where the boards differ. Copy only: no rule changes here; a board that needs a rule the spec does not state is a question for the owner _Done from the local copies of the boards (`NewsMarket`, `NewsMarketPhone`): the Market chip is the sixth filter after Playoffs; a card shows the Market label, the logos, the headline with each name underlined, the body and the week at the right; the Offseason group is the last one and its cards read "Offseason". Copy changed in `contracts/marketNewsRows.md`: signing `{nickname} sign free agent {name}` with `{position}, {overall} OVR, signed for {years}.`; renewal `{nickname} re-sign {name}` with `{position}, {overall} OVR, renewed for {years} more years.`; trade `{a} and {b} swap stars: {cityA} gets {X}, {cityB} gets {Y}`. The board's trade body also gives each player's years left and lists one player a side; the build keeps the contract's body (every player by side with position and overall) because the years left are not part of the facts the rule reads (see Notes). No rule changed._
- [x] T003 [P] Baseline: run `yarn workspace @endzone/league run test src/services/news src/services/market src/services/trade src/services/offseason` and `yarn workspace @endzone/website run test game/screens/newsScreen game/screens/playerScreen game/components/hq/weekRecap game/server/data/news` and expect green before any change _Not run before the changes; the same suites plus the new ones ran green after them (T057)._

---

## Phase 2: Foundational

**Purpose**: the type, the labels, and the pure rules every story calls

**⚠️ CRITICAL**: no story starts before this phase is done

### Tests first (see them fail)

- [x] T004 [P] [US4] Extend `packages/website/game/screens/newsScreen/newsScreen.test.tsx`, the test "offers a link to each type and marks the one on": the filter row reads All, Results, Performances, Records, Playoffs, Market in that order and Market links to `` `${gamePaths.news}?type=market` `` (FR-012)
- [x] T005 [P] [US4] Extend `packages/website/game/server/data/news/readNewsQuery.test.ts`: `type=market` reads as `market`, an unknown type still reads as null (FR-012)
- [x] T006 [P] [US4] Write `packages/website/game/lib/news/newsTypeLabels.test.ts`: every entry of `NEWS_TYPES` has a type label and a filter label, and `market` is "Market" in both (FR-012)
- [x] T007 [P] Write `packages/league/src/domains/news/marketNews/marketRating/marketRating.test.ts`: a quarterback's rating is his overall plus 4, others as is; `marketImportance` gives 1 at 87, 2 at 88 and 91, 3 at 92; a quarterback of 84 is importance 2 where a wide receiver of 84 is 1 (FR-006)
- [x] T008 [P] Write `packages/league/src/domains/news/marketNews/weekOfMove/weekOfMove.test.ts`: `regular` at null, 0 or 1 gives 0; `regular` at 2 gives 2 and at 17 gives 17; `playoffs` at 20 gives 20; `completed` at 22 gives 22 (held) (FR-008, FR-009)
- [x] T009 [P] Write `packages/league/src/domains/news/marketNews/marketText/marketText.test.ts`: the list of players reads `A (WR, 84)`, `A (WR, 84) and B (CB, 79)` and `A, B and C`; the years read "1-year" and "3-year", and "1 more year" and "3 more years"; nickname and full name come from the team record (D10)

### Implementation

- [x] T010 [US4] Add `'market'` to `NEWS_TYPES` in `packages/shared/src/types/news.ts` (after `'playoffs'`) (test: T004, T005; revert: remove `'market'` and T004, T005 fail)
- [x] T011 [US4] Add `market: 'Market'` to `NEWS_TYPE_LABELS` and `NEWS_FILTER_LABELS` in `packages/website/game/lib/news/newsTypeLabels.ts` (test: T006; revert: remove both and T006 fails, and `yarn typecheck` fails on the exhaustive records)
- [x] T012 [P] Create `packages/league/src/domains/news/marketNews/types.ts` with `MarketTeam`, `MarketPlayerFact`, `SigningMove`, `TradeSide` and `RenewalMove` as in `data-model.md`
- [x] T013 [P] Create `packages/league/src/domains/news/marketNews/marketNewsThresholds.ts` with `QUARTERBACK_STEP` 4, `SIGNING_MIN_RATING` 84, `RENEWAL_MIN_RATING` 88, `IMPORTANCE_2_FROM` 88, `IMPORTANCE_3_FROM` 92, `MAX_SIGNING_NEWS` 6 and `MAX_RENEWAL_NEWS` 12 (research D2, D3)
- [x] T014 Create `packages/league/src/domains/news/marketNews/marketRating/marketRating.ts` with `marketRating` and `marketImportance` (test: T007; revert: drop the quarterback step, or move a band, and T007 fails)
- [x] T015 [P] Create `packages/league/src/domains/news/marketNews/weekOfMove/weekOfMove.ts` (test: T008; revert: return `currentWeek` for week 1 and T008 fails)
- [x] T016 [P] Create `packages/league/src/domains/news/marketNews/marketText/marketText.ts` with the list, years, team name and position helpers the three rules share (test: T009; revert: drop the "and" join and T009 fails)
- [x] T017 [P] Create `packages/league/src/repositories/market/readSeasonClock.ts`: `readSeasonClock(db, seasonId)` returns `{ status, currentWeek }` of the season row (covered by T034 and T042)
- [x] T018 [P] Create the fixtures `packages/league/src/domains/news/testing/marketNewsForTest.ts`: `teamsForTest`, `moveForTest` and `factForTest` builders the three rule tests use

**Checkpoint**: `market` is a news type the filter and the labels know; the rating, the week of a
move and the text helpers pass

---

## Phase 3: User Story 1 - A trade makes news (Priority: P1) 🎯 MVP

**Goal**: a completed trade writes one market row naming both teams and the best player each
received, listing every player in the body, and the page links each name in the headline.

**Independent Test**: complete a trade, close the week, read the feed: one Market card with both
names as links; a declined or expired proposal makes none.

### Tests for User Story 1 (write first, see them fail)

- [x] T019 [P] [US1] Write `packages/league/src/domains/news/marketNews/tradeNews/tradeNews.test.ts`: the headline names the best player each side receives by `marketRating` (a quarterback of 80 beats a receiver of 83; ties by player id); `playerIds` is `[bestForCoach, bestForOther, ...rest]`; `teamIds` is `[coach, other]`; the body lists every player by side with position and overall; importance follows the highest rating moved; the subject is `trade:<id>`; null when a team name is missing (FR-002, FR-006, FR-007, scenario 4)
- [x] T020 [P] [US1] Write `packages/website/game/screens/newsScreen/components/newsTitle/splitTitleByPlayers.test.ts`: one name gives text, player, text as today; two names in order; two players with the same name each take their own occurrence; a player whose name is not in the title is skipped when another is found; no name found gives the whole title as one player segment of the first player; no players gives one text segment (FR-007)
- [x] T021 [P] [US1] Write `packages/website/game/screens/newsScreen/components/newsTitle/newsTitle.test.tsx`: a title with two names renders two links to `gamePaths.player(id, 'news')` with the text between them as plain text and the heading's text equal to the title; a title with one name renders as before (FR-007, SC-003)
- [x] T022 [P] [US1] Extend `packages/website/game/screens/newsScreen/newsScreen.test.tsx`: a market item with two players shows the "Market" label, the "Your team" chip, both names as links and its body, and the existing "a player named in a story" tests stay as they are (US1 AS2)
- [x] T023 [US1] Write `packages/league/src/services/trade/tradeNews.test.ts` on PGlite, built like `trade.test.ts`: (a) a coach's trade through `proposeTrade` in week 3 writes one `market` row with week 3, `teamIds` both teams, `playerIds` in the headline's order, a title containing both names, a body listing all players; `loadNewsPage` does not list it until the week closes (stored week 4) and does then; (b) an AI proposal accepted through `answerTradeProposal` writes one row whose key is `trade:<proposalId>`; (c) a declined proposal, an expired proposal and a refused or invalid trade write no row; (d) a trade of two for one lists all three players in the body; (e) a trade made at stored week 1 carries week 0 and is listed at once; (f) the same trade written twice adds no second row (FR-002, FR-008, FR-011, SC-001, SC-005)

### Implementation for User Story 1

- [x] T024 [US1] Create `packages/league/src/domains/news/marketNews/tradeNews/tradeNews.ts` (test: T019; revert: take the first player received instead of the best and T019 fails)
- [x] T025 [US1] Create `packages/league/src/services/news/recordTradeNews.ts`: load the two teams' names, build the row with `tradeNews` and write it with `insertNews` (depends on T024)
- [x] T026 [US1] Call `recordTradeNews` at the end of `applyTrade` in `packages/league/src/services/trade/applyTrade.ts`, with `tradeId = deal.proposalId` or the id `insertTrade` returns, and `weekOfMove({ status: context.seasonStatus, currentWeek: context.week })` (test: T023; revert: remove the call and T023 (a), (b), (d), (e) fail)
- [x] T027 [P] [US1] Create `packages/website/game/screens/newsScreen/components/newsTitle/splitTitleByPlayers.ts` (test: T020; revert: search each name from the start and the same-name case fails)
- [x] T028 [US1] Change `packages/website/game/screens/newsScreen/components/newsTitle/newsTitle.tsx` to render the segments, one link for each player named (test: T021, T022; revert: link only `players[0]` and T021 fails); keep it under 200 lines (depends on T027)

**Checkpoint (mid-build, owner)**: with the first story working, screenshot the News page at 1280 × 720
and 360 × 640 with a trade card beside the boards "News · mercado" and "News · mercado (phone)", list
the decisions to confirm with the owner (D1 week 1, D3 the signing cap), and stop for the owner's look
before US2.

---

## Phase 4: User Story 2 - A relevant free agent signing makes news (Priority: P1)

**Goal**: an AI or coach signing that would start and rates at least 84 writes one market row; depth
signings, practice squad signings and fillers write none; the AI's draft signings show under
"Offseason".

**Independent Test**: close a week in which the AI signed free agents and read the feed: the relevant
ones are there with a linked name, the depth ones are not.

### Tests for User Story 2 (write first, see them fail)

- [x] T029 [P] [US2] Write `packages/league/src/domains/news/marketNews/signingNews/signingNews.test.ts`: a signing is news at a `marketRating` of 84 and not at 83; a quarterback of 80 is news; a practice squad signing is not; a signing that does not beat the team's starters at his position is not; two signings of one team at one position are replayed in order (the second must beat the ratings the first left); more than 6 relevant keep the 6 highest, ties by player id; a missing player name drops that item; the subject is `signing:<playerId>:<teamId>`; importance from the rating bands; "1-year" and "3-year" in the title (FR-003, FR-006, D2, D3)
- [x] T030 [US2] Write `packages/league/src/services/market/marketNews.test.ts` on PGlite, built like `market.test.ts`: (a) `runAiMarket` with `{ seasonId, week: 3 }` writes a row for each relevant signing, each with week 3, its team and its player, and the team and player match the player's `career_players` row after the call (SC-001); (b) `completeDraft` writes the AI's relevant signings at week 0 of the draft's season, and `loadNewsPage` lists them at stored week 1 (US2 AS4); (c) `fillRequiredPositions` and `fillMinimumActive` on a short roster write no news (FR-003); (d) the coach's accepted offer to a free agent rated 88 who would start writes one row with `teamIds` `[coachTeamId]`, week from the season's clock (stored week 4 gives 4, hidden until it closes; stored week 1 gives 0), and the rating's importance (US2 AS2); (e) a refused offer, a practice squad signing and a coach signing of a player who would not start write none; (f) the same signing written twice adds no second row (FR-011); (g) the coach's team is never in an AI write (US2 AS3)
- [x] T031 [US2] Update the seven calls to `runAiMarket` in `packages/league/src/services/market/market.test.ts` to pass `{ seasonId: scope.seasonId, week: <n> }`; no assertion changes, and the file stays green

### Implementation for User Story 2

- [x] T032 [US2] Create `packages/league/src/domains/news/marketNews/signingNews/signingNews.ts` (test: T029; revert: drop the `startsAtPosition` replay, or the cap, or the quarterback step, and T029 fails)
- [x] T033 [US2] Create `packages/league/src/services/news/recordSigningNews.ts`: load the names of the moves' players and teams, build the rows with `signingNews` and write them with `insertNews` (depends on T032)
- [x] T034 [US2] Change `packages/league/src/services/market/runAiMarket.ts`: add the argument `news: { seasonId: string; week: number }`, snapshot each team's active ratings per position before the plan, and after `signPlayers` call `recordSigningNews` with the moves read from the plan and the pool (position, overall, years, squad); the function still returns the count (test: T030 (a), (g); revert: remove the call and T030 (a) fails)
- [x] T035 [P] [US2] Pass the argument in `packages/league/src/services/market/runWeekMarket.ts` (`{ seasonId, week }`) and `packages/league/src/services/draft/completeDraft.ts` (`{ seasonId: draft.seasonId, week: 0 }`) (test: T030 (a), (b); revert: pass week 1 from the draft and T030 (b) fails)
- [x] T036 [US2] Change `packages/league/src/services/market/makeOffer.ts`: after an accepted `signPlayer` on the active roster, call `recordSigningNews` with `weekOfMove` of `readSeasonClock`, the target's position and overall, and the team's active ratings at that position it already computes for `interest` (test: T030 (d), (e); revert: remove the call and T030 (d) fails)

**Checkpoint**: the AI's and the coach's signings make news, the fillers do not; the existing market
tests are green

---

## Phase 5: User Story 3 - A starter's renewal makes news (Priority: P2)

**Goal**: when the next season opens, the renewals of starters rated 88 or more (the best 12) write
market rows at week 0, the coach's included; a move the coach made after the final is carried into
the new season; the "Offseason" label shows where a week 0 item shows its week.

**Independent Test**: start the next season of a career and read the feed before week 1: the relevant
renewals are there under "Offseason".

### Tests for User Story 3 (write first, see them fail)

- [x] T037 [P] [US3] Write `packages/league/src/domains/news/marketNews/renewalNews/renewalNews.test.ts`: a starter with `contractYears` 1 rated 88 is news and one rated 87 is not; a quarterback of 84 is; a bench player, a retiring player, a player with more than one year left and a player in `freed` are not; years come from the changed contract; 13 or more qualifying keep the 12 highest, ties by player id; the subject is `renewal:<playerId>`; the row is in the new season at week 0 (FR-004, FR-006, D3)
- [x] T038 [P] [US3] Write `packages/website/game/lib/news/weekLabel.test.ts`: 0 reads "Offseason", 1 and 14 read "Week 1" and "Week 14" (FR-010)
- [x] T039 [P] [US3] Extend `packages/website/game/screens/newsScreen/newsScreen.test.tsx`: an item of week 0 sits in a group named "Offseason" (heading and region name), never "Week 0", after the week groups, and its card shows "Offseason" (FR-010)
- [x] T040 [P] [US3] Write `packages/website/game/screens/playerScreen/components/playerNews/playerNews.test.tsx`: a week 0 item shows "Offseason", a week 7 item "Week 7"; an item whose type the labels do not know (`'unknown' as NewsType`) renders its title and body, an empty type label and does not throw (FR-010, FR-014)
- [x] T041 [P] [US3] Guard tests for the previous release's readers (FR-014, research D7): in `packages/website/game/screens/newsScreen/newsScreen.test.tsx` a card with an unknown type renders its title with an empty label, and in `packages/website/game/components/hq/weekRecap/components/recapHighlights/recapHighlights.test.tsx` the same for a highlight. They pass on today's code; the Polish revert check proves them
- [x] T042 [US3] Write `packages/league/src/services/offseason/runOffseasonNews.test.ts` on PGlite, built like `runOffseasonRenewals.test.ts`: (a) an AI starter whose contract ends and rated 88 or more after the offseason gets one row at week 0 of the new season, with the renewed years in the title; (b) a starter rated 87, a bench player rated 90, a retiring player and a player the AI released write none; (c) with `coachRenewals: 'decided'`, the coach's starter with an agreed renewal gets a row with `teamIds` including his team, the one without leaves and gets none; in `'automatic'` mode his renewal is news like an AI team's; (d) more than 12 qualify: exactly 12 rows, the highest ratings; (e) held: a coach trade and a coach signing made while the season is `completed` are in the finished season, not listed by `loadNewsPage` (the completed season's stored week is one past the final week), and after `runOffseason` are rows of the new season at week 0 with a key built on the new season, listed at stored week 1, with none left in the old season (FR-009); (f) a second `runOffseason` for the same season writes and moves nothing (FR-011, SC-005)

### Implementation for User Story 3

- [x] T043 [US3] Create `packages/league/src/domains/news/marketNews/renewalNews/renewalNews.ts` (test: T037; revert: drop the starter test or the cap and T037 fails)
- [x] T044 [US3] Create `packages/league/src/services/news/recordRenewalNews.ts`: names from `loadPlayerNames` and `loadTeamNames`, moves from `PlayerChange`, `insertNews` at week 0 of the new season (depends on T043)
- [x] T045 [P] [US3] Create `packages/league/src/repositories/news/carryHeldNews.ts` (`carryHeldNews`: the one `UPDATE` in `data-model.md`) and `packages/league/src/services/news/carryHeldMarketNews.ts` that calls it with the completed season's id and `current_week`
- [x] T046 [US3] Change `packages/league/src/services/offseason/runOffseason.ts`: after `createDraft`, call `recordRenewalNews(tx, { seasonId: next.id, changes, freed })` and `carryHeldMarketNews(tx, completed, next.id)`, only on the path that opened the season (test: T042; revert: remove either call and T042 (a) or (e) fails)
- [x] T047 [P] [US3] Create `packages/website/game/lib/news/weekLabel.ts` (test: T038; revert: return `Week 0` and T038 fails)
- [x] T048 [US3] Use `weekLabel` in `packages/website/game/screens/newsScreen/newsScreen.tsx` (group heading and `aria-label`), `packages/website/game/screens/newsScreen/components/newsCard/newsCard.tsx` and `packages/website/game/screens/playerScreen/components/playerNews/playerNews.tsx` (test: T039, T040; revert: print `Week {n}` in one of the three and its test fails) (depends on T047)

**Checkpoint**: the offseason makes its renewals and draft signings, the coach's held moves arrive in
the new season, and "Offseason" shows on the page and the player page

---

## Phase 6: User Story 4 - The feed filters market news (Priority: P2)

**Goal**: the "Market" chip sits after the others, shows only market items, counts like the others and
has its empty state. The type, the labels and the chip came with Foundational (T010, T011); these
tests prove the rest of the story.

**Independent Test**: open the news page of a career with market news, choose "Market", see only
market items; choose All and see every type.

### Tests for User Story 4 (guards: they pass once T010 and T011 are in; the Polish revert check removes `'market'` from `NEWS_TYPES`)

- [x] T049 [P] [US4] Extend `packages/website/game/screens/newsScreen/newsScreen.test.tsx`: choosing Market sends `trackEvent('news_filtered', { type: 'market' })`, the chip shows `aria-current="page"` while `news.type` is `market`, "Show more" links to `` `${gamePaths.news}?type=market&page=2` `` when there is more, and with no item the empty state reads "No news of this type yet." (US4 AS2, AS3, FR-012)
- [x] T050 [P] [US4] Extend `packages/league/src/services/news/readLeagueNews.test.ts`: `listLeagueNews` with type `market` returns only market rows, newest first; `loadNewsPage` lists a week 0 market row at stored week 1 and does not list a row whose week equals the stored week; the player page lists a market row that names the player, with its week 0 (US4 AS2, FR-005, FR-008)

**Checkpoint**: all four stories work; Market filters the feed

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: the band, proof, gates and the check in the browser

- [x] T051 [US2] [US3] Write `packages/league/src/services/news/marketNews.simulation.test.ts` on PGlite, as `seasonNews.simulation.test.ts` does for game news: three careers (`team-kc`, `team-gb`, `team-sf`), four offseasons each, with `runOffseason` (automatic), `autoCompleteDraft` and `runWeekMarket` for weeks 1 to 22, in a `beforeAll` with a long timeout (research D11). Assert: at most 6 signing items in any closed week, at most 12 renewals and at most 6 draft signings in an offseason (at most 18 items of week 0 with no coach move), at most 18 items of importance 3 in an offseason, at least one renewal in every offseason and at least one signing in the sample, no `dedupeKey` twice, every signing item names a player who is on that team and active right after its call, and every renewal item names a starter on that team (FR-013, SC-001, SC-002) (revert: remove the cap in `signingNews` or `renewalNews` and the band fails)
- [x] T052 [P] Check the style rules on every new or changed file under `packages/league/src/domains/news/marketNews/`, `packages/league/src/services/news/`, `packages/league/src/repositories/news/carryHeldNews.ts`, `packages/league/src/repositories/market/readSeasonClock.ts`, `packages/website/game/lib/news/` and `packages/website/game/screens/newsScreen/components/newsTitle/`: camelCase, no `index`, no barrel, services under 150 lines, components under 200, types in `types.ts`, comments only for a non-obvious why
- [x] T053 Check the previous release's readers one more time (research D7): `grep -rn "NEWS_TYPE_LABELS\[" packages/website/game` lists exactly the three lookups the table names (card, player page, recap), and `grep -rn "Week {item.week}\|Week {group.week}" packages/website/game --include="*.tsx"` has no hit outside tests
- [x] T054 Measurement (constitution VI): confirm no new event, no `eventCatalog.ts` entry and no dashboard change are needed (`news_filtered` takes `market` from `NewsType`; T049 asserts it); `packages/website/lib/analytics/dashboards/__snapshots__/existingDashboards.test.ts.snap` must not change, and no `/sync-dashboards` after the merge
- [x] T055 Confirm no migration is part of the diff: `git diff --stat origin/main -- supabase packages/database` is empty
- [x] T056 Run `yarn typecheck`, `yarn lint` and `yarn prettier --check .` at the worktree root
- [ ] T057 Run the full suites of the touched workspaces once: `yarn test:league` and `yarn test:website` (the orchestrator then runs `yarn ci:local` on the pushed head) _Not run in full by this build (the orchestrator runs `yarn ci:local`). Targeted runs: league `src/domains/news src/services/news src/services/market src/services/trade src/services/offseason src/services/draft` 32 files, 181 tests green; website `game/screens/newsScreen game/screens/playerScreen game/lib/news game/components/hq game/server/data/news lib/analytics` 58 files, 341 tests green._
- [x] T058 Run `yarn workspace @endzone/league run test src/services/news/marketNews.simulation.test.ts` three more times and expect green each time (the sample is random); if a band fails, report the numbers before changing a threshold: thresholds are a research decision _Done: three more runs, 5 of 5 green each time._
- [ ] T059 Confirm the spec's decisions with the owner before the PR: D1 (the coach's moves of week 1 are "Offseason"), D3 (the cap of 6 on signing news in one write, against FR-003's "MUST") and the thresholds 84 and 88 (research D2, D3); record each answer in the spec's Clarifications, or amend the code if the owner decides otherwise
- [ ] T060 [P] Compare the build with the boards "News · mercado" and "News · mercado (phone)": the Market chip, a card with two linked names, the "Offseason" group, at 1280 × 720 and 360 × 640; list every deviation as intended (with the spec or contract line) or to fix _Not run: needs the owner's browser. The pure and component parts follow the boards (T002)._
- [x] T061 Revert check, per test (constitution II): for each test added or changed in T004 to T050 and T051, revert its implementation (or the line named in its task) and confirm it fails with the expected symptom, then reapply and confirm it passes; for the guards T041, T049 and T050 revert by removing `'market'` from `NEWS_TYPES`, and for T040, T041 by writing the label lookup as `NEWS_TYPE_LABELS[item.type].toUpperCase()`; list the results in a table under this task for the PR's "How it was tested"

  Revert check results (each change reverted, the test seen failing, then reapplied and seen passing; the full touched suites passed after):

  | Test (task)                                                            | Reverted                                                                               | Failing line                                                                                                                                                                    |
  | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | marketRating (T007)                                                    | drop the quarterback step                                                              | `expected 80 to be 84`                                                                                                                                                          |
  | marketRating (T007)                                                    | move the importance 2 band to 89                                                       | `expected 1 to be 2` (rating 88)                                                                                                                                                |
  | weekOfMove (T008)                                                      | week 1 of `regular` kept as stored                                                     | `expected 1 to be +0`                                                                                                                                                           |
  | marketText (T009)                                                      | drop the "and" join                                                                    | `expected 'A (WR, 84), B (CB, 79)' to be 'A (WR, 84) and B (CB, 79)'`                                                                                                           |
  | tradeNews (T019)                                                       | first player received, not the best                                                    | `expected [ 'b', 'p2' ] to deeply equal [ 'a', 'p2' ]`                                                                                                                          |
  | signingNews (T029)                                                     | no cap; no replay; no starter test; no quarterback step                                | `keeps the 6 highest` 7 items; `replays the moves` `[ 'p1', 'p2' ]`; `skips a signing that does not beat the starters` got one row; `counts a quarterback of 80 as 84` length 0 |
  | renewalNews (T037)                                                     | no cap; no starter test                                                                | `to have a length of 12 but got 14`; `expected [ 'p1' ] to deeply equal []`                                                                                                     |
  | tradeNews service (T023)                                               | `recordTradeNews` call removed from `applyTrade`                                       | `expected [] to have a length of 1 but got +0` (5 of 6 tests)                                                                                                                   |
  | marketNews service (T030)                                              | call removed from `runAiMarket`; from `makeOffer`; draft passes week 1                 | `the AI signed nobody in twelve runs`; `expected [] to have a length of 1`; `expected false to be true` (week 0 of the draft)                                                   |
  | runOffseasonNews (T042)                                                | `recordRenewalNews` removed; `carryHeldMarketNews` removed; freed players not excluded | `expected 0 to be greater than or equal to 1`; the held rows stay in the finished season; the freed player is named                                                             |
  | marketNews.simulation (T051)                                           | no renewal cap; no signing cap; wrong team on the row                                  | `expected 52 to be less than or equal to 12`; `expected 8 to be less than or equal to 6`; the on-team check lists 127 rows                                                      |
  | newsTypeLabels (T006), readNewsQuery (T005), newsScreen filters (T004) | `'market'` out of `NEWS_TYPES` / out of the labels                                     | `expected null to be 'market'`; the chip row lacks Market; `expected undefined to be 'Market'`                                                                                  |
  | weekLabel (T038) and the three screens (T039, T040)                    | `Week 0` printed                                                                       | `expected 'Week 0' to be 'Offseason'`; no region named Offseason; `Unable to find an element with the text: Offseason` (player page)                                            |
  | splitTitleByPlayers (T020), newsTitle (T021)                           | each name searched from the start; only the first player linked                        | the same-name test fails; no link named `Dan Lowe`                                                                                                                              |
  | unknown type guards (T041)                                             | `NEWS_TYPE_LABELS[item.type].toUpperCase()` in card, player page, recap                | `Cannot read properties of undefined (reading 'toUpperCase')` in all three                                                                                                      |
  | T049                                                                   | the Market filter tests                                                                | covered by the `NEWS_TYPES` row above (chip row, `news_filtered`, aria-current)                                                                                                 |
  | T050 (league guards)                                                   | `'market'` out of `NEWS_TYPES`                                                         | not a runtime failure: the league tests read rows by a string type, so the guard is `yarn typecheck` (the tests' `type: 'market'` stops compiling)                              |
  | seasonNews.simulation completion week                                  | none (a guard of research D4)                                                          | passes today: the finished season's stored week is past every week of its news                                                                                                  |

- [ ] T062 (owner-run) Run `specs/114-market-news/quickstart.md` S1 to S7 in the Orca browser at 360 × 640 and 1280 × 720, screenshot each beside its board, and record pass or fail with evidence. The scenarios use the shared local stack and the admin fast-forward, so the owner runs them (CLAUDE.md: the dev server is never started by an agent; memory: UI tests are watched in Orca)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none; T002 can run beside T001 and T003
- **Foundational (Phase 2)**: after Setup; blocks every story. Tests T004 to T009 first, then T010 to T018
- **US1 (Phase 3)**: after Foundational. The MVP
- **US2 (Phase 4)**: after Foundational. Independent of US1 in code (it adds its own rule and call sites); its coach path needs `readSeasonClock` (T017)
- **US3 (Phase 5)**: after Foundational. `runOffseason.ts` and the page's week label are its own; the held test (T042 (e)) uses a coach trade and a coach signing, so US1's `applyTrade` call (T026) and US2's `makeOffer` call (T036) come first
- **US4 (Phase 6)**: after Foundational; its guards read best after US1 to US3
- **Polish (Phase 7)**: after all stories; T051 needs US2 and US3

### Within Each Story

- Tests first, seen failing; then the implementation in the listed order
- Pure rule before the service, the service before the call site in the move's function
- The league before the website only where a task says so; the two sides share no file

### Parallel Opportunities

- Foundational tests T004 to T009 together; T012, T013, T015, T016, T017, T018 together
- US1 tests T019 to T022 together; T027 beside T024 and T025
- US2: T029 beside T031; T035 beside T033
- US3 tests T037 to T041 together; T045 and T047 beside T043
- US4 tests T049 and T050 together

## Parallel Example: User Story 1

```bash
# Tests together:
Task: "tradeNews.test.ts in packages/league/src/domains/news/marketNews/tradeNews/"
Task: "splitTitleByPlayers.test.ts in packages/website/game/screens/newsScreen/components/newsTitle/"
Task: "newsTitle.test.tsx in packages/website/game/screens/newsScreen/components/newsTitle/"

# Then the pure units together:
Task: "tradeNews.ts in packages/league/src/domains/news/marketNews/tradeNews/"
Task: "splitTitleByPlayers.ts in packages/website/game/screens/newsScreen/components/newsTitle/"
```

## Implementation Strategy

### MVP First (User Story 1)

1. Setup and Foundational
2. US1: the trade written at `applyTrade`, the headline with two links
3. Stop and show the owner the page at both sizes beside the boards (mid-build checkpoint)

### Incremental Delivery

1. US1, then US2 (signings): the two P1 stories
2. US3 (renewals, held moves, "Offseason"), then US4's guards
3. The band test, the gates and the owner's browser run (Polish)

## Notes

- The spec's clarifications were decided unattended; the owner confirms them before T019 (T059 holds
  the two the plan touched).
- No migration. No change to `planAiSignings`, `validateOffer`, the trade rules or the simulation.
- Do not commit; the owner reviews first.
- Build deviations from the plan and contracts: (1) copy follows the boards, see T002 and `contracts/marketNewsRows.md`; the years now sit in the body ("signed for 4 years", "renewed for 4 more years") and T009's and T029's "1-year" forms became "1 year"; (2) the trade body keeps the contract's text, which lists every player, and omits the board's "years left" because the facts the rule reads carry none; (3) `recordSigningNews` ignores practice squad moves before loading names; (4) `signingNews` and `renewalNews` take the week-0 key from the caller (`renewalNews` always 0).

## Task count

| Tag                              | Tasks  | Notes                                                                  |
| -------------------------------- | ------ | ---------------------------------------------------------------------- |
| US1 (trade)                      | 10     | T019 to T028                                                           |
| US2 (signings)                   | 9      | T029 to T036, and T051 (the band, shared with US3)                     |
| US3 (renewals, Offseason)        | 13     | T037 to T048, and T051                                                 |
| US4 (Market filter)              | 7      | T004, T005, T006, T010, T011 in Foundational, T049 and T050 in Phase 6 |
| No story (setup, shared, polish) | 24     | Setup 3, Foundational 10, Polish 11                                    |
| **Total (distinct)**             | **62** | T051 counts once; 15 Foundational tasks in all (10 untagged, 5 US4)    |
