---
description: 'Task list for the offseason draft (RED-98)'
---

# Tasks: Offseason draft

**Input**: `specs/098-offseason-draft/` (plan.md, spec.md, research.md, data-model.md,
contracts/draftActions.md, quickstart.md)

**Tests**: required by the constitution (II): every rule ships with its test, written first and seen
to fail. Statistical outputs are asserted as bands over seeded samples, never as exact values.

**Paths**: `L` = `packages/league/src`, `W` = `packages/website`, `D` = `packages/database/src`,
`S` = `packages/shared/src`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: different files, no dependency on an unfinished task.
- Run `yarn test` for each touched workspace before every commit; every hunk maps to an FR.

## Phase 1: Setup

- [x] T001 [P] Schema `D/schema/drafts.ts`, `draftPicks.ts`, `draftProspects.ts` per data-model.md (enum checks, RLS, indexes, unique `prospect_id` per draft), exported where the other schemas are
- [x] T002 [P] Shared view types in `S/types/draft.ts` (`BoardProspect`, `DraftedProspect`, `DraftPickView`, `DraftPageData`, `DraftBlockData`, `DraftState`) with no real-rating field on `BoardProspect`
- [x] T003 Generate the migration with `yarn db:generate` into `supabase/migrations/<ts>_offseason_draft.sql`; check it only creates tables (FR-014); run `yarn db:reset` and the migration tests in `packages/tools`

---

## Phase 2: Foundational (blocks every story)

**Purpose**: the pure rules, the draft's creation and the offseason without automatic rookies.

- [x] T004 [P] Extract `freshName` from `L/domains/offseason/generateRookie/generateRookie.ts` to `L/domains/offseason/rookieNames/freshName.ts` unchanged, with its test (name never reused in a career, suffix fallback)
- [x] T005 [P] `L/domains/draft/draftClass/generateDraftClass.ts` + `types.ts` + `constants.ts` (position table, size 260, rating spread, range width, grade buckets) + test: same career and year gives the same class; size, position counts and ages inside the bands; range always contains the real rating; names unique; ranks 1..n without gaps (FR-002, SC-003)
- [x] T006 [P] `L/domains/draft/draftOrder/buildDraftOrder.ts` + test: 18 non-playoff by record worst first, then wild card, divisional, conference, super bowl loser, champion 32nd; strength-of-schedule tie, then seeded draw; 7 rounds of the same order; 224 slots (FR-003)
- [x] T007 [P] `L/domains/draft/slotScale/slotContract.ts` + test: first pick is the named top salary, last is `SALARY_CAP.ROOKIE_MINIMUM`, never rising, four years (FR-004)
- [x] T008 [P] `L/domains/draft/prospectValue/prospectValue.ts` and `L/domains/draft/teamNeeds/teamNeeds.ts` + tests: value from range midpoint and potential only; needs from missing starters and old starters
- [x] T009 `L/domains/draft/chooseProspect/chooseProspect.ts` + `weights.ts` + test: deterministic for the same state, ties by rank then id, falls back to any position when the group is empty, never reads the real rating (FR-006); depends on T008
- [x] T010 [P] `L/domains/draft/rosterTrim/planTrim.ts` + test: releases the lowest-value non-starters until within 53 active and 16 practice squad, never a starter (FR-010)
- [x] T011 `L/services/draft/readDraftOrderInputs.ts` (playoff finish, record, strength of schedule from the completed season's games) + integration test on PGlite
- [x] T012 `L/services/draft/createDraft.ts` writes the draft, 224 picks and 260 prospects in batches of 1,000 from the career-and-year seed; test that a second call does not duplicate (FR-001)
- [x] T013 `L/services/offseason/retirePlayers.ts` replaces `replaceRetirees.ts` (retire only, no replacement, no depth slot); drop the rookie salary from `rookieContext.ts` and delete `generateRookie.ts` and its test; `recordOffseasonChanges` writes `replacedBy` null (FR-001)
- [x] T014 Wire `L/services/offseason/runOffseason.ts`: no rookies, no `runAiMarket`, call `createDraft` after the year opens, all in the one transaction; update `runOffseason.test.ts` (no rookies created, class and order exist, legacy path unchanged)

**Checkpoint**: starting a season creates a draft; the pure rules are tested.

---

## Phase 3: User Story 1 - Make my pick (P1) 🎯 MVP

**Goal**: the coach drafts from the board or by auto-pick; the rookie joins on the slot contract.

**Independent Test**: coach holds pick 1, drafts a prospect: he leaves the board, joins the team with
the slot salary and four years, and the next team is on the clock.

- [x] T016 [US1] `L/services/draft/runDraftPicks.ts`: loads board, needs and payroll once, loops the pure choice in memory, inserts `players` and `career_players` (free jersey number on the team), updates picks and prospects in batches, advances `currentPick`; passes a slot the team cannot afford (FR-004, FR-005, FR-006)
- [x] T017 [US1] `L/services/draft/makeCoachPick.ts`, `passCoachPick.ts`: career lock and `drafts` row `for update`; refuse `stale_pick`, `not_your_pick`, `prospect_unavailable`, `no_cap_space` with the space needed; tests for each refusal and for the happy path (FR-004, FR-005, FR-012)
- [x] T018 [US1] `L/services/draft/autoCompleteDraft.ts` (the coach's picks by auto-pick, then `completeDraft` from T026, so build T026 first) and `autoPick` path in `makeCoachPick.ts`; test: auto-pick is the same prospect for the same state
- [x] T019 [US1] `L/services/draft/loadDraftPage.ts` read model: board with `rangeLow`, `rangeHigh`, `potential`, never `overall_rating`; position-group filter data; test that the serialized page of an open draft contains no real rating of any undrafted prospect (SC-006), and that a drafted prospect shows his real rating
- [x] T020 [US1] Actions `W/game/server/actions/draft/makeDraftPick.ts`, `autoPick.ts`, `passPick.ts` with `playerAction`, `ActionRefusal` and `captureServerEvent` (`draft_pick_made`, `draft_pick_passed`); tests in the style of `makeOffer.test.ts` including a dismissed coach and another career's draft (FR-012)
- [x] T021 [US1] `W/app/play/draft/page.tsx`, `gamePaths.draft`, `W/game/screens/draftScreen/draftScreen.tsx` with `components/board`, `positionFilter`, `onTheClock`, `pickConfirm`; refusal messages (cap space, stale); read the artboards `Draft · página` (on the clock) and its phone version first; screen test

**Checkpoint**: a coach can draft one prospect end to end.

---

## Phase 4: User Story 2 - Follow the draft (P1)

**Goal**: next pick, sim to my pick, sim to the end, resumable.

**Independent Test**: coach holds pick 14; "sim to my pick" makes picks 1 to 13 and stops with him on
the clock; a reload shows the same state.

- [x] T022 [US2] `L/services/draft/simDraft.ts` modes `next`, `to_my_pick`, `to_end` over `runDraftPicks`; tests: exactly one pick, stop on the coach, whole draft, state survives a new call, two concurrent calls make one pick (US2 scenario 5), a 224-pick `to_end` finishes within the time one week simulation test allows (SC-004)
- [x] T023 [US2] Action `W/game/server/actions/draft/simDraft.ts` with `draft_simulated`; refusals `draft_complete`, `on_the_clock`; test
- [x] T024 [US2] Screen parts `pickFeed`, `myPicks`, `teamNeeds`, `simControls` in `draftScreen/components/`; `draft_viewed` through `trackEvent` with the state; state `waiting`; artboard `Draft · página` (waiting) and `Topo do jogo durante o draft`; screen tests

**Checkpoint**: the whole draft can be played or simulated and resumed.

---

## Phase 5: User Story 3 - The draft's place in the year (P1)

**Goal**: week 1 waits for the draft; completion hands the league over to the season.

**Independent Test**: start the next season: no rookies, a 224-pick order, week 1 refused; after the
last pick week 1 opens and the undrafted are free agents.

- [x] T025 [US3] `L/services/draft/readyForWeekOne.ts` (open draft throws `ConflictError` code `draft_open`; no row or a complete one passes; coach trim once, `drafts.trimmedAt`) + test incl. a legacy career without a draft (FR-008, US3 scenario 6)
- [x] T026 [US3] `L/services/draft/completeDraft.ts`: undrafted prospects to `players`/`career_players` as free agents, `runAiMarket`, `planTrim` for the other teams, draft `complete`, `draft_completed` data; test: counts, no prospect drafted twice over many seeded drafts (SC-001), no pick leaves a team over the cap (SC-002), the AI fills holes (FR-009, FR-010)
- [x] T027 [US3] Call `readyForWeekOne` from `L/services/season/advanceSeasonWeek.ts`, `L/services/watchGame/openWatchRound.ts`, `W/game/server/actions/liveGame/kickoff.ts` and `simulateGame.ts`; coverage test `readyForWeekOneCoverage.test.ts` that fails when a week advance or game start skips the guard (SC-005); surface the refusal with a link to the draft
- [x] T028 [US3] `L/services/draft/loadDraftBlock.ts` and `W/game/components/hq/draftBlock/draftBlock.tsx` (up next, on the clock, complete) wired in `hqContent`; artboard `HQ · bloco do draft` and its phone version; tests
- [x] T029 [US3] `Draft` tab in `W/game/components/career/careerBar/components/careerTabs/careerTabs.tsx` while the year's draft exists and week 1 has not been played; header strip during the draft; update `careerBar.test.tsx`
- [x] T030 [US3] Roster warning for the coach above the limits (Central block and draft summary) and its test; coach trimmed at week 1 only when still above (FR-010)
- [x] T031 [US3] Fired coach (RED-14): the picks of the team he takes over are his, his old team's become the AI's; test
- [x] T032 [US3] Empty-position and no-cap-space edge cases: AI and auto-pick fall back to any position; a coach who passes every pick still completes; tests
- [x] T033 [US3] `fastForwardWeek` calls `autoCompleteDraft` after `runOffseason`; update its tests
- [x] T034 [US3] Update the chained-season tests (`twoSeasons.test.ts`, `playoffPaths.test.ts`, `resetSeason.test.ts`, the fast forward tests) to call `autoCompleteDraft` after each `runOffseason`; the full `yarn test:league` passes

**Checkpoint**: the season cycle runs offseason, draft, week 1.

---

## Phase 6: User Story 4 - See the class I drafted (P2)

**Goal**: the closing view of the coach's rookies.

**Independent Test**: complete a draft: the class lists the picks with contracts that add up to the
rookie payroll shown in the Central.

- [x] T035 [US4] `loadDraftPage` class section (pick, player, position, real rating, potential, contract, links to the Roster and the free agents) and `draftScreen/components/myClass`; artboard state `complete`; test (US4 scenarios 1 and 2)
- [x] T036 [US4] `draftBlock` complete state: rookies signed, rookie payroll, top pick; the Draft tab leaves the bar after week 1; tests

---

## Phase 7: Polish & Cross-Cutting

- [x] T037 [P] Measurement (constitution VI): `draft_viewed`, `draft_pick_made`, `draft_pick_passed`, `draft_simulated`, `draft_completed` in `W/lib/analytics/eventProperties.ts` and `eventCatalog.ts`, `draft` in `featureCatalog.ts`, the engagement dashboard charts in `W/lib/analytics/dashboards/`; a test per event; `/sync-dashboards` after the merge
- [x] T038 [P] Docs: `docs/GAME_RULES.md` covers the engine only and never mentioned rookies replacing retirees; nothing to change
- [x] T039 `yarn typecheck`, `yarn lint`, `yarn prettier --check .`, `yarn test` for every touched workspace
- [ ] T040 Run `quickstart.md` in the browser at `localhost:3000/play`, desktop and 390px, against the artboards; record pass or fail (pending, owner: the running dev server serves the main checkout, not this worktree)
- [ ] T041 After the PR is pushed: `yarn ci:local` on its head

---

## Dependencies & Execution Order

- Setup (T001 to T003) first; T003 needs T001.
- Foundational: T004 to T008 and T010 in parallel; T009 after T008; T011 after T006; T012 after T005,
  T006, T011; T014 after T012 and T013.
- US1 needs Foundational. US2 needs T016. US3 needs T016 and T018; T026 is built before T018. US4 needs US3's `completeDraft`.
- Polish after the stories.

## Parallel Example: Foundational

```text
T004 freshName    T005 generateDraftClass    T006 buildDraftOrder
T007 slotContract    T008 prospectValue and teamNeeds    T010 planTrim
```

## Implementation Strategy

1. Setup and Foundational, then US1: the MVP is one draft with one coach pick.
2. US2 makes the draft playable; US3 makes it part of the year and gates week 1. Ship US1 to US3
   together, since without the gate the draft can be skipped.
3. US4 closes the loop; Polish measures and validates.

## Notes

- The prospect table, the offseason without the AI market and the guard are decisions in research.md
  (1, 8, 9).
- Named values (position table, weights, slot scale) are tuned by playing, not by test constants.
- No other ticket's folder is touched; the only spec edit is the Assumption on prospects.
