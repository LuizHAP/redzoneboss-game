# Tasks: Week recap after advancing

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/weekRecap.md, quickstart.md

**Tests**: required by the constitution (II): each rule ships with its test, written before the
code it covers.

## Phase 1: Setup

None beyond the worktree.

## Phase 2: Foundational (blocks every story)

- [x] T001 Add `HubRecapOffReason`, `HubWeekRecap` and `HubSnapshot.recap` to `packages/shared/src/types/hub.ts` (data-model.md), and `recap: null` to the snapshot built without a season in `packages/league/src/domains/hub/buildHubSnapshot/buildHubSnapshot.ts` and to `packages/website/game/__tests__/mocks/hubSnapshot.ts`
- [x] T002 Test then write `packages/league/src/domains/hub/buildWeekRecap/buildWeekRecap.ts` (+ `types.ts`): the week rules of research D2 (the latest closed week; the week being played, an older week, a future week, an empty week and the completed season's Super Bowl), the off reasons of research D3, `games` without the team's game, in the Central's week order, each with its saved status and score
- [x] T003 Test then pass `recapWeek` through `HubSnapshotInput` and `buildHubSnapshot` (recap `null` when not asked) and add the `recapWeek` parameter to `loadHubSnapshot` in `packages/league/src/services/hub/hubSnapshotService.ts`
- [x] T004 Add `recapWeek` to `packages/website/game/server/data/hub/getHub.ts`, read `?recap` in `packages/website/app/play/dashboard/page.tsx` (parsed like the schedule's week), and add `dashboardRecap(week, from?)` to `packages/website/game/navigation/gamePaths.ts` (contracts/weekRecap.md)
- [x] T005 Test (server test database) the Central's data: once week 1 is closed, `getHub(player, 1)` yields a recap whose games and scores equal the saved rows of week 1, and week 2 and no week yield none, in `packages/website/game/server/data/hub/getHub.test.ts`; the address parsing lives in `packages/website/game/server/data/hub/readRecapWeek.ts` (tested for `x`, `0`, `-1`, `7.5`, a list and nothing)

## Phase 3: User Story 1 - From the Central (P1)

**Goal**: Advance in the Central lands on the recap of the week it closed.

**Independent Test**: advance a done week from the Central and compare the dialog with that week's
saved games.

- [x] T006 [P] [US1] Test then write `packages/website/game/components/hq/weekRecap/components/recapTeamLine/recapTeamLine.tsx`: W/L/T chip, score with the team's points first, vs/@, opponent mark and name; or the off reason's text (research D5)
- [x] T007 [US1] Test then write `packages/website/game/components/hq/weekRecap/weekRecap.tsx` (+ `types.ts`): the game's Dialog with the title of research D5, the team line, the other games with the Central's `LeagueGameRow` in a grid (one column below `sm`), a scrolling body, CONTINUE; Escape and a click outside close it like CONTINUE
- [x] T008 [US1] Test then write `packages/website/game/hooks/useWeekRecap/useWeekRecap.ts`: open while `snapshot.recap` is set and not closed in this visit; close removes `recap` and `from` with `window.history.replaceState`; does not reopen for the same week
- [x] T009 [US1] Test then render the dialog from `packages/website/game/components/hq/hqPage/hqPage.tsx` and, after `advance` resolves ok, `router.replace(gamePaths.dashboardRecap(week))` with the week it closed (no navigation on failure)
- [x] T010 [US1] Mid-build checkpoint: the dialog on the local stack after an Advance from the Central (dark and light, desktop and 400 px), shown to the owner before going on
  - 2026-10-28, local stack from this worktree (site on 3002, another app on 3000), Packers career after `yarn db:reset`:
    - Live game, week 1: FAST SIM, "Continue to Next Week" → `/play/dashboard?recap=1&from=game`, "Week 1 final", W @ TB 30–27 and 15 games; all 16 scores equal the saved rows.
    - Week 2 by address (`?recap=2`) at 400 px, light and dark: team line on top, list scrolls, CONTINUE fixed. Continue drops `recap` from the address; reload and `?recap=1|3|9|x` open no dialog.
    - Central: fast-forward (RED-96) to the end of the regular season, Packers out; "Advance to the Divisional round" → `?recap=18`, "Wild Card final", "Out of the playoffs" and the round's 6 games, equal to the saved rows.
    - Found: a live game that ends closes its week by itself (all 16 games final), so leaving the game page without its continue shows the next week with no recap; the Central's Advance appears only on a bye or in the playoffs. Unchanged behaviour, reported to the owner.

## Phase 4: User Story 2 - After a live game (P1)

**Goal**: the live game's final continue lands on the recap of its week.

**Independent Test**: finish a live game, press continue, and the recap of that week opens with
the game's final score.

- [x] T011 [US2] Test then make `packages/website/game/hooks/useLiveGameBroadcast/usePostGameAdvance.ts` go to `dashboardRecap(week, 'game')` when the advance is ok, and to the plain Central on failure and for a game opened finished (FR-010)

## Phase 5: User Story 3 - Playoff rounds (P2)

**Goal**: each playoff round closed by the Central or a live game has its recap; Simulate rest and
Watch have none.

**Independent Test**: on a PGlite career in the playoffs, advance a round and check the recap's
title, the team's line or reason and the round's games.

- [x] T012 [US3] Test a Wild Card recap's reasons through the snapshot (top seed → first-round bye, no seed → out of the playoffs) in `packages/league/src/domains/hub/buildHubSnapshot/buildHubSnapshot.test.ts`; the round rules themselves are in `buildWeekRecap.test.ts`
  - Simulate rest and Watch: `useSimulateRest` never navigates (it reloads the Central in place) and `watchRoundScreen.test.tsx` already asserts the plain `/play/dashboard`, so neither can carry a recap; no change needed there.

## Phase 6: Polish & Measurement

- [x] T013 Measurement (constitution VI): test then add `week_recap_viewed` to `packages/website/lib/analytics/eventProperties.ts` (browser) and `eventCatalog.ts`, send it once from `useWeekRecap` with the properties of research D6 (`via` from `from`), and add the "Resumos da semana vistos" chart to `packages/website/lib/analytics/dashboards/engagementDashboard.ts`
- [x] T014 Run the full suite (`yarn test`), `yarn typecheck`, `yarn lint`, prettier on touched files
  - 2026-10-28: `yarn test` green before the port change (backend 696, engine 939, league 599, website and the rest); after it, shared 942 and backend 698 green, and the touched website tests; typecheck, lint and prettier clean. The pre-push hook runs the whole suite again.
- [x] T015 Run quickstart.md on the local stack and record results here
  - 2026-10-28, local stack (site on 3002): scenarios 1, 2 and 4 as recorded in T010, plus: the reopened week-1 game's "Back to Central" opens no recap; "Divisional final" (Packers out, 4 games) from the Central's Advance; Simulate rest to the end of the season opens no recap and the Central shows the Super Bowl and the season's honors. Not run: a recap where the team plays a playoff game or has the first-round bye (the Packers missed the playoffs; both are covered by `buildWeekRecap.test.ts` and `buildHubSnapshot.test.ts`), and the event with a real PostHog key (covered by `useWeekRecap.test.ts`).

## Added by the owner at the checkpoint (2026-10-28)

The checkpoint stopped because another project's Next server took port 3000 while the game's was
down. The owner asked for `yarn dev` to move each server to the next free port, in this PR.

- [x] T016 `packages/shared/src/utils/freePort.ts` (+ test): a port is taken when a listen on `::` or on `127.0.0.1` fails (on macOS a server on every IPv6 address leaves 127.0.0.1 free, which the backend's old 127.0.0.1-only check missed); `findFreePort(start, skip)`
- [x] T017 `packages/backend/src/config/pickServerPort.ts` (+ test, fails against the old code): `PORT`, then the saved port, then 3001 are where the search starts, not a demand; `server.ts` uses it
- [x] T018 `scripts/devServers/devServers.ts` behind `yarn dev`: the site from 3000 (never 3001), the backend from 3001 (never the site's), passed as `next dev -p` and `PORT`, both addresses printed; `supabase/config.toml` allows auth redirects to `localhost:*/play/**`; CLAUDE.md says so

- [x] T019 [US1] Owner's call at the checkpoint: on a phone the team line names the opponent by its nickname (`Colts`), in full from `sm` up; test in `recapTeamLine.test.tsx`. Leaving the live game without its continue stays without a recap (spec edge case).

## Dependencies

- T001 → T002 → T003 → T004 → T005.
- US1: T006 → T007; T008 needs T001; T009 needs T004, T007, T008; T010 after T009.
- US2 (T011) needs T004. US3 (T012) needs T005.
- T013 needs T008. T014–T015 last.

## Parallel opportunities

T006 and T008 touch different files and can be written together; T011 can go beside US1 once T004
is in.

## Implementation Strategy

Foundation (the recap in the snapshot, proven against saved games), then US1 to the checkpoint
(T010), then US2, US3, measurement, polish. MVP: Phases 2–3.
