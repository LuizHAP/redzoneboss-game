# Tasks: Contract renewals

**Input**: `specs/105-contract-renewals/` (spec.md, plan.md, research.md, data-model.md, contracts/renewalActions.md, quickstart.md)

**Tests**: required by the constitution (II): every rule ships with a test, listed with its task.

**Format**: `- [ ] T### [P] [US#] Description with file path`. `[P]` means a different file with no dependency on an unfinished task.

## Phase 1: Setup

- [x] T001 Add `renewalSalary`, `renewalYears` and `renewalRefusal` (with the two checks of data-model.md) to `packages/database/src/schema/careerPlayers.ts`, then run `yarn db:generate` to write `supabase/migrations/<ts>_contract_renewals.sql`, its snapshot and the journal entry
- [x] T002 [P] Create `packages/shared/src/types/renewal.ts` with `RenewalStatus`, `RenewalRow`, `RenewalsPage`, `RenewalsBlock`, `RenewalReason`, `RenewalResult` per data-model.md, and add `renewals: RenewalsBlock | null` to `packages/shared/src/types/hub.ts`
- [x] T003 [P] Extract `startsAt` from `packages/league/src/services/market/makeOffer.ts` into `packages/league/src/domains/market/startsAtPosition/startsAtPosition.ts` with `startsAtPosition.test.ts`; `makeOffer.ts` imports it

## Phase 2: Foundational (blocks every story)

- [x] T004 [P] Create `packages/league/src/domains/renewal/nextSeasonPayroll/nextSeasonPayroll.ts` and its test: contracts above one year plus pending renewals, an unrenewed expiring player counts zero
- [x] T005 [P] Create `packages/league/src/domains/renewal/validateRenewal/validateRenewal.ts` and its test: window `completed` only, not on team or not expiring, already renewed, years 1 to 5, salary under the minimum, cap with `missing`, and the re-offer of a player with a pending renewal; each case shown to fail with its rule removed
- [x] T006 Create `packages/league/src/repositories/renewal/renewalRows.ts`: read the coach team's expiring players with their pending renewal and refusal, `saveRenewal`, `saveRefusal`, `clearRenewals(careerId)`

## Phase 3: User Story 1 - Renew a player who is leaving (P1) MVP

**Goal**: the coach offers a salary and years and the player answers by interest.
**Independent test**: offering the asked contract is accepted and saved; a low offer is refused with the level; the same state gives the same answer.

- [x] T007 [US1] Create `packages/league/src/services/renewal/offerRenewal.ts`: `lockCareer`, validate, `askingContract` at zero unsigned weeks, `interest` with the completed season's win percentage and `startsAtPosition`, save the renewal or the refusal level, return `RenewalResult` with the interest factors
- [x] T008 [US1] Add `packages/league/src/services/renewal/renewal.test.ts` covering accept, refuse with `warm` and `cold`, the refusal cleared by a later accept, no re-offer after accept, a closed window, determinism, and two simultaneous offers making one contract
- [x] T009 [P] [US1] Create `packages/league/src/services/renewal/loadRenewalsPage.ts` returning `RenewalsPage` (rows with asking contract and status, next season's payroll, cap, floor and space), null without a completed season; test in `renewal.test.ts`
- [x] T010 [US1] Create `packages/website/game/server/actions/renewals/offerRenewal.ts` through `playerAction` (input `playerId`, `salary`, `years`) with `offerRenewal.test.ts` (accepted, each refusal, dismissed coach, no career)
- [x] T011 [P] [US1] Create `packages/website/game/server/data/renewals/getRenewalsPage.ts`, `packages/website/app/play/renewals/page.tsx` (redirect to the Central when null) and `page.test.tsx`; add `renewals` to `packages/website/game/navigation/gamePaths.ts` and `packages/website/game/lib/career/careerPaths.ts`
- [x] T012 [US1] Create `packages/website/game/screens/renewalsScreen/` per the `Renewals · página` artboard: `renewalsScreen.tsx`, `types.ts`, `useRenewalActions.ts`, components `capStrip`, `expiringList`, `offerPanel` (salary, years, cap impact before and after, the interest level and factors after an answer, the refusal banners of `lib/market/offerOutcome.ts` style in `game/lib/renewals/renewalOutcome.ts`); `renewalsScreen.test.tsx`

## Phase 4: User Story 2 - The cap holds (P1)

**Goal**: the cap space shown is next season's and an offer over it is blocked.
**Independent test**: with little space an offer above it is refused with the missing amount even when the player would accept; releasing a player grows the space.

- [x] T013 [US2] In `renewal.test.ts` add the cap cases (refused before the player answers, space after a release, an accepted renewal counted in the next offer, re-offer of the same player replacing his own pending salary)
- [x] T014 [US2] In `renewalsScreen.test.tsx` and `offerPanel` show the amount missing for `no_cap_space`, disable Offer renewal when the browser's before/after already exceeds the cap, and recompute the strip after each answer

## Phase 5: User Story 3 - Who is not renewed goes to free agency (P1)

**Goal**: "Start the next season" applies the renewals and frees the rest.
**Independent test**: an unrenewed expiring player is a free agent after the start; a renewed one keeps the new contract; the fast forward still renews everyone.

- [x] T015 [US3] Create `packages/league/src/domains/renewal/planCoachExpirations/planCoachExpirations.ts` and its test: renewed gets years and salary, unrenewed is freed in `decided` mode and keeps `renewContract` in `automatic`, a retiring player retires, other teams and non-expiring players untouched
- [x] T016 [US3] Add the pending renewal fields to `loadOffseasonPlayers.ts` and `domains/offseason/planOffseason/types.ts`, an optional `salary` to `PlayerChange`, write it in `applyPlayerChanges.ts`
- [x] T017 [US3] Change `packages/league/src/services/offseason/runOffseason.ts` to take `{ coachRenewals: 'decided' | 'automatic' }`, apply `planCoachExpirations`, free the unrenewed with `freePlayers`, clear the pending columns, and return `playersLeft`; update `runOffseason.test.ts` with the renewed, unrenewed and automatic cases
- [x] T018 [P] [US3] Pass `automatic` in `fastForwardWeek.ts` and in the callers in `draft.test.ts`, `draftEdges.test.ts`, `twoSeasons.test.ts`, `playoffPaths.test.ts`, `resetSeason.test.ts`
- [x] T019 [US3] Pass `decided` in `packages/website/game/server/actions/season/startNextSeason.ts`, return `playersLeft`, and extend its test
- [x] T020 [US3] Create the dialog `playersLeaveDialog` in `packages/website/game/screens/renewalsScreen/components/` per the `Iniciar a temporada com jogadores saindo` artboard and open it from the "Start the next season" button (find its component with `grep -rn startNextSeason packages/website/game`) when `renewals.leaving` is above zero; tests for the dialog, "Back to renewals" and confirm

## Phase 6: User Story 4 - See what is ending (P2)

**Goal**: the Central block, the career tab and the cap screen links.
**Independent test**: at the end of a season the block and the tab show the counts; after the next season starts they are gone.

- [x] T021 [P] [US4] Create `packages/league/src/services/renewal/loadRenewalsBlock.ts` and wire it into `services/hub/hubSnapshotService.ts` and `domains/hub/buildHubSnapshot/{types,buildHubSnapshot}.ts`; update `packages/website/__tests__/mocks/hubSnapshot.ts` with `renewals: null`; test in `renewal.test.ts`
- [x] T022 [P] [US4] Create `packages/website/game/components/hq/renewalsBlock/` (`renewalsBlock.tsx`, `types.ts`, test) per the `HQ · bloco de renovações` artboard and add it to `hqContent.tsx`
- [x] T023 [US4] Add the `Renewals` tab after `Market` in `careerTabs.tsx` and `careerBar.tsx` (shown while the window is open), and link each expiring contract of the Market cap screen to `gamePaths.renewals`; update their tests

## Phase 7: Polish and cross-cutting

- [x] T024 Measurement: add `renewals_viewed` (browser) and `renewal_offered`, `renewal_players_left` (server) to `lib/analytics/eventProperties.ts`, `eventCatalog.ts`, the features `renewals` and `central.renewals` to `featureCatalog.ts`; send them from `useRenewalActions`/the page tracker, `offerRenewal.ts` and `startNextSeason.ts`; two charts in `lib/analytics/dashboards/engagementDashboard.ts` and its test
- [x] T025 [P] Update the spec's Original Issue check, `docs` or CLAUDE.md only if a rule changed (none expected); confirm `yarn db:generate` leaves no diff
- [x] T026 Run the `quickstart.md` Automated block and fix what fails: `yarn test` of every touched workspace, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`
- [x] T029 [US3] `domains/market/weekOneShortfall` and the check in `services/draft/readyForWeekOne.ts` (week 1 only), with the `roster_short` code in `game/server/actions/games/draftClosedGuard.ts`; tests in `weekOneShortfall.test.ts` and `draftClosedGuard.test.ts`
- [x] T030 [US3] `fastForwardWeek.ts` completes an open draft and checks the roster before week 1; `fastForwardAfterStart.test.ts`
- [x] T031 [US3] `domains/market/rosterNeeds` and `services/market/loadRosterNeeds.ts`: the needs and the week 1 box data in `MarketPage`, the `view=recommended` filter in `loadMarketPage`, `marketQuery` and `marketAddress`; test in `market.test.ts`
- [x] T032 [US3] Market screen per `Market · Free agents recomendados`: `weekOneRosterBox`, the Show switch in `agentFilters`, `components/roster/needBadge` in `agentTable`; tests in `marketScreen.test.tsx`
- [x] T033 [US3] Draft per `Draft · board com recomendados`: `rosterNeeds` in `DraftPageData`, the Recommended chip and badges in `bigBoard`, week 1 in `teamNeeds`; tests in `draftScreen.test.tsx`
- [x] T034 Features `market.recommended` and `draft.recommended` in `featureCatalog.ts`, sent from the Show switch, the week 1 box link and the board chip

- [x] T027 Run the `quickstart.md` By hand steps in the browser against the local Supabase (start the dev server only if none is running, and stop what you started)
- [ ] T028 Run `yarn ci:local` on the pushed head and open the pull request titled `RED-105: Mercado: renovação de contratos`

## Dependencies and order

- T001 to T003 first; T004 and T005 need T002; T006 needs T001.
- US1 (T007 to T012) needs Phase 2. US2 builds on US1's service and screen. US3 needs T001, T006 and the schema, and not the screen; T019 and T020 need US1's page data for the count. US4 needs US1 and T017.
- Suggested MVP: Phases 1 to 3 plus Phase 5, since without T017 nothing ever applies a renewal.

## Parallel examples

- T002 and T003 together; T004 and T005 together; T009 with T010 once T007 exists; T021 and T022 together.
