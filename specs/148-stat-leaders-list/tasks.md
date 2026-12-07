---
description: 'Task list for RED-148: Standings Players tab, scrollable leaders, pinned row, photo and logo'
---

# Tasks: Standings Players Tab, Full Scrollable Leaders with Your Player Pinned, Photo and Logo, and a Check of Low Live-Game Numbers

**Input**: Design documents from `specs/148-stat-leaders-list/`

**Prerequisites**: plan.md, spec.md, research.md (the measurement is done, R1), data-model.md, contracts/

**Tests**: required by constitution II. Each story lists its tests first; write them, see them fail on the
current code, then build. Paths are under `packages/` unless they start with `specs/`.

**Organization**: one phase per user story. The phases are in dependency order, not priority order: US4
(the read) feeds US3 and US2, and US3 (the row) is used by US2 (the box). The spec's priorities are P1 for
US1 and US2, P2 for US3 and US4.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves
- The website's typecheck is red between T019 and T031 (the screen still reads the old shape); it is one
  branch, and T031 turns it green.

## Phase 1: Setup

- [x] T001 Baseline on the worktree before any change: `yarn install` done, `.env` and `.env.development.local` copied, then `yarn workspace @endzone/league run test src/domains/playerPage src/services/playerStatsTracker src/services/stats src/services/gameFinalization` and `yarn workspace @endzone/website run vitest run game/components/standings game/screens/standingsScreen game/server/data/stats` all green. Note the counts in the PR notes; no file changes.
- [x] T002 [P] Open the three RED-148 artboards on the canvas "Redzone Boss Admin" (spec, Design source) and add to `specs/148-stat-leaders-list/research.md` section R5 the sizes the build follows: photo diameter, row height, bar height, scroll box height at 360, 390, 1280 and 1440 px, paddings, chip and text sizes, the colors of the bar's top border and highlight. Where an artboard differs from the 56 px row and 40 px photo defaults of the plan, the artboard wins and the contracts' numbers are updated in the same commit. Never amend `spec.md`.

## Phase 2: Foundational (blocks US2, US3 and US4)

- [x] T003 [P] Write failing tests in `packages/league/src/domains/playerPage/leaderCategories.test.ts` for `positionsOfLeaderCategory` (QB for passing, RB and FB for rushing, RB FB WR TE for receiving, the nine defenders for tackles, sacks and interceptions, K for field goals and extra points, P for punting) and `leaderColumnOf` (the column and the `tiebreak` of field goals, `defensive_interceptions` for `interceptions`) (FR-007, FR-009).
- [x] T004 [P] Write failing tests in `packages/website/game/navigation/standingsSearchParams.test.ts` (new): `loadStandingsSearchParams` reads `subTab` for each of the twelve keys, defaults to `passingYards` when absent, and falls back to `passingYards` for an unknown value; the other params are unaffected (contract `standingsSearchParams.md`).
- [x] T005 [P] Add the test helper `packages/website/game/__tests__/fakeIntersectionObserver.ts`: installs a fake `IntersectionObserver` on `globalThis`, records the observed element, root and `rootMargin`, and exposes `report(element, isIntersecting)`; `restore()` removes it. No test of its own (it is exercised by T025 and T026).
- [x] T006 Add `leaderColumnOf` and `positionsOfLeaderCategory` to `packages/league/src/domains/playerPage/leaderCategories.ts`, reading the existing `COLUMNS` and `BY_POSITION`; no second map. T003 passes.
- [x] T007 Add `subTab: parseAsStringLiteral(LEADER_CATEGORIES).withDefault('passingYards')` to `standingsSearchParams` in `packages/website/game/navigation/standingsSearchParams.ts`, importing `LEADER_CATEGORIES` from `@endzone/shared/types/playerPage`. T004 passes.

**Checkpoint**: the category map and the address are ready; the stories can start.

## Phase 3: User Story 1 - The coach can trust the numbers of his own team's players (Priority: P1)

**Goal**: record whether the live path loses plays or stats (done: no gap, `research.md` R1) and make sure
no play row is ever credited to a player it does not name.

**Independent Test**: finish live games, then compare each player's season stats with the plays that name
him; feed a play row with no player id to the stats service and see nobody credited.

### Tests for User Story 1

- [x] T008 [P] [US1] In `packages/league/src/services/stats/liveGameStatsService.test.ts`, replace the case "should auto-assign players when playerId is missing" (around line 244) with failing tests: a pass, a run, a field goal and an extra point row with `playerId: null` credit no player (`incrementMany` receives no entry for the team's QB, RB, WR or kicker), a pass row with `playerId` set and `secondaryPlayerId: null` credits the passer and no receiver, and a row with ids still credits the ids it names (FR-003, FR-006, acceptance 3).
- [x] T009 [P] [US1] New integration test `packages/league/src/services/gameFinalization/seasonStatsMatchPlays.integration.test.ts`, built like `boxScoreMatchesGame.integration.test.ts` (`initTestDatabase`, `oneGamePerWeek`, `backgroundGameSimulation.finishLiveGame` for 4 games): every pass and run row names its player; each player's `player_stats` equals the sum, over the games, of the plays that name him (attempts, completions, passing yards, carries, rushing yards, targets, receptions, receiving yards, touchdowns); and in each game the highest-rated active QB of each team holds all of the team's passing yards (FR-002, SC-002, acceptance 2).

### Implementation for User Story 1

- [x] T010 [US1] Remove the position fallback: delete `autoAssignPlayer`, `getPlayerByPosition`, `getPlayersByPosition`, `selectReceiverByWeight` and the `PlayerAssignments` interface from `packages/league/src/services/stats/statsCalculators.ts`, and make `calculatePlayerStatsFromPlays` in `packages/league/src/services/stats/liveGameStatsService.ts` credit only the ids a row carries (`playerId`, `secondaryPlayerId`, `defensivePlayerId`); keep `startingSpecialists`. The team box score (`teamGameStatsCalculator.ts`) still counts every row. T008 and T009 pass.
- [x] T011 [US1] Run `yarn workspace @endzone/league run test src/services/stats src/services/gameFinalization src/services/backgroundGameSimulation src/services/instantGame` and confirm green and that `git diff --stat origin/main -- packages/league/src/services/backgroundGameSimulation/__snapshots__` is empty (the loop is untouched, FR-005: no stats are rewritten).

**Checkpoint**: the stats rule can no longer credit a player by position; the equality is pinned.

## Phase 4: User Story 4 - "Your player" is the right player in every category (Priority: P2)

**Goal**: one league read gives the whole ordered list of a category, the coach's player and every rank, for
all twelve categories, from the season roster.

**Independent Test**: a season where the coach's team has a starter and a backup, inserted in both orders,
returns the starter; a touchdown category ranks by touchdowns; a kicker has a real rank.

### Tests for User Story 4

- [x] T012 [P] [US4] New `packages/league/src/services/statLeaders/readCategoryLeaders.test.ts` (PGlite) failing first: the list holds a player with a stat row, one game and more than 0 of the stat, from any position (a quarterback's rushing yards stay in Rushing Yards); an own-position player with 0 and one game is in; an own-position player with 0 and no game is out; a player with no stat row is out; free-agent rows carry a null `teamId`; order is value descending, then last name, first name, id; field goals break a tie on attempts first; `rank` equals index plus one; `photoUrl` is carried; the season roster scope decides the team (use the fixture of `careerLeaders.test.ts`: the same player on different teams in two careers) (FR-009, FR-011, acceptance 4.5, 4.6).
- [x] T013 [P] [US4] New `packages/league/src/services/statLeaders/getStatLeaders.test.ts` (PGlite) failing first: with two quarterbacks and two running backs on the coach's team, inserted in both database orders, `ownPlayerId` is the one with more of the stat (acceptance 4.1); a player 3rd in passing yards and 1st in passing touchdowns has rank 1 in the touchdown category (acceptance 4.2); the coach's kicker has a rank in Field Goals that is not -1 or null (acceptance 4.3); each of the twelve categories returns an `ownPlayerId` for a coach's team with a player in it, Tackles, Sacks, Interceptions, Extra Points and Net Punting Yards included (acceptance 4.4); two players tied on the value rank in the list's order and the own row's rank equals its index plus one (acceptance 4.5); a coach's player with no stat row in a list that has other rows is appended last with `rank: null`, `value: 0`, `gamesPlayed: 0` and named by `ownPlayerId`; an empty list gives `rows: []`, `teams: {}` and `ownPlayerId: null`; a team with nobody at the category's positions gives `ownPlayerId: null`; `teams` holds each row's team with `logoUrl`; for every player with a value above 0 the rank equals `leaderRankOf`'s rank for the same player and category; port the case "find the team's own player by the career's roster" of `careerLeaders.test.ts` (Cincinnati and Buffalo in one career, Cincinnati in the other) (FR-007 to FR-010).
- [x] T014 [P] [US4] Rewrite `packages/website/game/server/data/stats/getLeaders.test.ts` for `getLeaders(player, category)` (the default category has rows with `teams`, the coach's kicker is the own player of `fieldGoalsMade`), and update the leaders fixtures in `packages/website/game/server/careerIsolation.test.ts` (line 155 reads `passingYards[0].passingYards`) and `packages/website/game/server/data/standings/standingsAfterCleanup.test.ts` to the new shape.

### Implementation for User Story 4

- [x] T015 [US4] Create `packages/league/src/services/statLeaders/types.ts` with `LeaderEntry`, `LeaderTeam` and `StatLeaders` as in `data-model.md`.
- [x] T016 [US4] Create `packages/league/src/services/statLeaders/readCategoryLeaders.ts` (at most 150 lines): `player_stats` for the season inner-joined to `rosterOf(db, await rosterScopeOfSeason(db, seasonId))`, `games_played >= 1`, the stat above 0 or the position among `positionsOfLeaderCategory` (only the category's `position` for K and P categories), ordered in SQL by the stat, the tiebreak, last name, first name, id; the column name comes only from `leaderColumnOf`. Maps rows to `LeaderEntry` with `rank` = index plus one. T012 passes.
- [x] T017 [P] [US4] Create `packages/league/src/services/statLeaders/ownLeader.ts` (pure: the first row of the coach's team, or null) and `packages/league/src/services/statLeaders/readOwnFallback.ts` (the coach's best-rated active player at the category's own positions, rating descending then id, read from the season roster).
- [x] T018 [US4] Create `packages/league/src/services/statLeaders/getStatLeaders.ts` (at most 150 lines): the list, the own player (the fallback row appended with `rank: null` only when the list has rows and none of the team), and the `teams` lookup (`teams` rows for the distinct ids, with `logoUrl`). No `console.log`. T013 passes.
- [x] T019 [US4] Rewrite `packages/website/game/server/data/stats/getLeaders.ts` to `getLeaders(player, category)` calling `getStatLeaders`, replace `StatLeader` and `userTeamPlayer` in `packages/website/game/server/data/stats/types.ts` with `StatLeadersRead` as in the contract, and pass `search.subTab` from the `players` case of `packages/website/game/server/data/standings/readStandingsTab.ts`. T014 passes.
- [x] T020 [US4] Delete `packages/league/src/services/playerStatsTracker/findTeamPlayerLeaders.ts` and remove its case and import from `packages/league/src/services/playerStatsTracker/careerLeaders.test.ts` (ported in T013). `getTopStatLeaders`, `findLeaders` and `leaderRankOf` stay as they are.

**Checkpoint**: `yarn workspace @endzone/league run test src/services/statLeaders src/services/playerStatsTracker` is green; the website server tests are green; the screen is not yet moved.

## Phase 5: User Story 3 - Each row shows the player's photo and the team's logo (Priority: P2)

**Goal**: a row with the photo (initials as fallback), the team's logo and abbreviation, the rank, the value
and the per game value, in every category.

**Independent Test**: render rows with a photo and a logo, and with neither; check each.

### Tests for User Story 3

- [x] T021 [P] [US3] Add failing cases to `packages/website/game/components/roster/playerPhoto/playerPhoto.test.tsx`: `fallback="initials"` shows `JL` for "Jordan Love" when `photoUrl` is null, when it is empty, and after the image's `error` event, with no `img` left; the default fallback still shows the jersey number (the roster is unchanged); a photo link of the league's CDN is requested resized (`c_thumb,g_face,w_80,h_80`) (FR-014, acceptance 3.1, 3.2).
- [x] T022 [P] [US3] New `packages/website/game/components/standings/playerPerformance/components/leaderRow/leaderRow.test.tsx` failing first: the photo, then initials for no photo and for a broken one; `TeamMark` draws the logo when the team has `logoUrl` and the colored badge when it has none or it breaks, with the abbreviation in the sub line; the per game value is `x.x/game` with one decimal in a yards category, in a touchdown category, and `0.0/game` with 0 games; a null rank shows a dash; the "Your player" chip and the highlight appear only when `isOwn`; the row is one link to `gamePaths.playerFromLeaders(id, category)`; the name has `truncate` inside a `min-w-0` flex child so it cannot push the value (FR-013 to FR-016, acceptance 3.1 to 3.4).

### Implementation for User Story 3

- [x] T023 [US3] Add `fallback?: 'number' | 'initials'` (default `'number'`) to `packages/website/game/components/roster/playerPhoto/types.ts` and `playerPhoto.tsx`; the initials are the first letters of the first and last name in the same circle. T021 passes.
- [x] T024 [US3] Rewrite `packages/website/game/components/standings/playerPerformance/components/leaderRow/leaderRow.tsx` (the `<li>`), add `leaderRowLink.tsx` (the link and its cells: rank, `PlayerPhoto` `sm` with `fallback="initials"`, `TeamMark` with `logoUrl`, name and chip, sub line, value and per game) and update `types.ts` to the contract's props (`entry`, `team`, `category`, `isOwn`, `href`). Row height from T002 (default 56 px). T022 passes.

**Checkpoint**: a row renders its photo and logo from the new read; the list is still the old container.

## Phase 6: User Story 2 - The full list in a scroll container with my player pinned (Priority: P1)

**Goal**: every player of the category in a labelled scroll box, the coach's row pinned at the bottom while
its place is out of view.

**Independent Test**: render the list with a fake observer; drive the coach's row in and out of view; count
the copies in the accessibility tree.

### Tests for User Story 2

- [x] T025 [P] [US2] New `packages/website/game/hooks/useRowOutOfView/useRowOutOfView.test.ts` (with T005's fake) failing first: `null` before the first report; `true` when the row reports not intersecting (above, below or under the bar's zone); `false` when it reports intersecting; the observer is rooted on the scroller with a bottom root margin of minus the inset; it disconnects on unmount and re-observes when the row element changes; with no row it returns `false` (FR-012).
- [x] T026 [P] [US2] New `packages/website/game/components/standings/playerPerformance/components/leadersList/leadersList.test.tsx` failing first: all rows render, more than ten (acceptance 1); the region is labelled "<category> leaders, all players", has `tabIndex` 0 and `overflow-y: auto` (FR-017); the bar shows with the coach's rank, value and per game when the fake reports out of view (acceptance 2, 5), goes away when it reports in view (acceptance 3), and is absent when the coach is in the visible first rows (acceptance 4) and when `ownPlayerId` is null (acceptance 7); `getAllByRole('link', { name: /Jordan Love/ })` has length 1 while the bar shows, the bar's link has `tabIndex` -1 and its wrapper `aria-hidden` (acceptance 9); the bar's link and the row's link have the same `href` (acceptance 8); exactly one "Your player" chip and one highlighted row in the list, and the bar is the only other copy (FR-013); the region is remounted on a category change so the scroll returns to 0 (FR-020, acceptance 6).
- [x] T027 [P] [US2] Update `packages/website/game/components/standings/playerPerformance/playerPerformance.test.tsx` and the leaders fixtures of `packages/website/game/screens/standingsScreen/standingsScreen.test.tsx` to the new shape: the meta text is "All players this season" and "Top 10 this season" is gone; a chip click writes `subTab` to the address with the page read again (not a client swap: re-rendering with the next category's `leaders` shows its rows); the chips' pressed state follows the address while `aria-busy` shows during the transition; the empty list shows "No players found for this category" and no bar; `null` shows "No stat data available"; the old per-team highlight cases are replaced by "only the own player is highlighted" (FR-011, FR-013, FR-020).

### Implementation for User Story 2

- [x] T028 [US2] Create `packages/website/game/hooks/useRowOutOfView/useRowOutOfView.ts` (at most 100 lines) as in the contract. T025 passes.
- [x] T029 [US2] Create `packages/website/game/components/standings/playerPerformance/components/leadersList/leadersList.tsx` and `types.ts` (the relative wrapper, the keyed scrolling region at the artboards' height, the `<ol>` of `LeaderRow`, the one-row spacer, optional `content-visibility: auto` on rows only if T036 shows janky scrolling) and `packages/website/game/components/standings/playerPerformance/components/pinnedLeader/pinnedLeader.tsx` and `types.ts` (the absolute bar, `aria-hidden`, link `tabIndex` -1, sharing `LeaderRowLink`). Each file at most 200 lines. T026 passes.
- [x] T030 [US2] Rewrite `packages/website/game/components/standings/playerPerformance/playerPerformance.tsx` (at most 200 lines): the chips, the meta text "All players this season", `LeadersList`, the pending state; the category in the address is `useQueryState('subTab', ...)` with `shallow: false` and a transition; remove the "Your player" block under the list. Update `statCategories.ts` (the key type comes from `LEADER_CATEGORIES`; drop `statKey`) and `types.ts`. T027 passes.
- [x] T031 [US2] Confirm `packages/website/game/screens/standingsScreen/standingsScreen.tsx` needs no change beyond types (it passes `leaders` through and already uses `shallow: false`), and that `yarn workspace @endzone/website run typecheck` and `yarn workspace @endzone/website run vitest run game/components/standings game/screens/standingsScreen game/server` are green.
- [ ] T032 [US2] Checkpoint with the owner: in the Orca browser at `localhost:3000/play/standings?tab=players`, screenshot the pinned, the in-place and the phone states next to the three artboards and list the deviations and the choices to confirm (the end-of-list spacer, the "All players this season" text, the row and photo sizes). Do not start the dev server.

**Checkpoint**: the tab shows the whole list, pinned and in-place states, photo and logo.

## Phase 7: Polish and Cross-Cutting Concerns

- [ ] T033 Revert check, one by one, run in its own process group with a timeout (kill the group on timeout, then `ps -axo pid,ppid,etime,command | grep "node (vitest"` and kill any with PPID 1): for each of T003, T004, T008, T009, T012, T013, T014, T021, T022, T025, T026, T027 restore the production files it covers from `origin/main` (not the test), run the test, record that it fails with the expected symptom, put the change back and record that it passes. T009 is a guard for a path with no gap: record the symptom it shows when `calculatePlayerStatsFromPlays` is made to drop a row's `playerId`. Put the table in `specs/148-stat-leaders-list/research.md` as R8.
- [ ] T034 Full suites at the tip: `yarn test` (league, tools, website projects), `yarn typecheck`, `yarn lint`, `yarn prettier --check .`; `catalogCoverage.test.ts` and `noRawCapture.test.ts` green; no `console.log` in the new files; every new component at most 200 lines, service at most 150, hook at most 100 (`wc -l`); no `index.ts`, no barrel; `git status` shows nothing from `packages/league/src/measureRed148`.
- [ ] T035 Check the diff for scope: `findTeamPlayerLeaders.ts`, the stats fallback and the Standings files change; `getTopStatLeaders`, `findLeaders`, `leaderRankOf`, the engine, the migrations and the player page do not. Every hunk maps to a task above; any other hunk is removed.
- [ ] T036 Run `quickstart.md` in the Orca browser (1440, 1280, 390 and 360 px; dark and light), every step 1 to 13, with a screenshot per state and the deviation list from the artboards; fix what fails and record pass or fail with evidence in the PR's "How it was tested". Step 12 decides whether `content-visibility: auto` goes on the rows (T029) or windowing becomes a follow-up.
- [ ] T037 Budget check (SC-006): run the payload script of `specs/148-stat-leaders-list/measure/payload.test.ts.txt` adapted to `getStatLeaders` (research.md R1, "Reproduce") for the default category and Tackles on the 18-week test season, and record rows, kilobytes and median read time against today's 79.6 KB and 192 ms in `research.md` R3.
- [ ] T038 PR: title `RED-148: Aba Jogadores da classificação: números baixos do meu time, lista completa com rolagem, foto e logo`, body from `.github/PULL_REQUEST_TEMPLATE.md` (What changed, How it was tested, Migrations: none); after the push, `yarn ci:local` on the pushed head. The verdict "no gap in the live path, no engine issue" and the wrong-player finding go in What changed.

## Dependencies and Execution Order

- Phase 1 then Phase 2 (blocks the stories). T003, T004, T005 in parallel; T006 after T003; T007 after T004.
- US1 (Phase 3) needs only Setup; it can run in parallel with US4.
- US4 (Phase 4) needs T006. Tests T012, T013, T014 in parallel; T015 then T016, T017, T018, T019, T020 in that order.
- US3 (Phase 5) needs T019 (the entry shape) and T006; US2 (Phase 6) needs US3 (T024), T005, T007 and T019.
- Polish needs every story.

## Parallel Opportunities

```text
# Phase 2
T003, T004, T005
# Phase 3 and Phase 4 can run together after Phase 2
T008, T009 | T012, T013, T014
# Phase 5
T021, T022
# Phase 6
T025, T026, T027
```

## Implementation Strategy

1. Setup and Foundational.
2. US1 and US4 (the numbers and the read). Stop and run the league suites.
3. US3, then US2. Stop at T032 and show the owner the three states against the artboards.
4. Polish: revert checks, full suites, the walk-through, the budget, the PR.

## Notes

- Never amend `spec.md`, the clarifications or the Design source. A question for the owner goes in the PR.
- No migration, no analytics change, no engine change. A finding in the engine would be recorded in `research.md`; there is none.
- Comments only for a non-obvious why. Never cite RED-148, FR ids or task ids in code.
