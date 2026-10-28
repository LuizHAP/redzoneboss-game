# Tasks: Admin fast-forwards a career through real weeks

**Input**: spec.md, plan.md, research.md, data-model.md, contracts/adminFastForward.md,
quickstart.md

**Tests**: required by the constitution (II): each rule ships with its test, written before the
code it covers.

## Phase 1: Setup

None beyond the worktree.

## Phase 2: Foundational (blocks every story)

- [x] T001 Add the nullable jsonb `fast_forward` column to `packages/database/src/schema/careers.ts` and generate its migration with `yarn db:generate` into `supabase/migrations/`
- [x] T002 [P] Define `FastForwardTarget`, `FastForwardMark`, `FastForwardStep` and `FAST_FORWARD_LAPSE_MS` in `packages/league/src/services/fastForward/types.ts`
- [x] T003 Test then write `packages/league/src/services/fastForward/fastForwardMark/fastForwardMark.ts`: `takeMark` (conditional update; refuses a fresh mark, replaces a stale one and returns it), `touchMark`, `clearMark`, `isMarkHeld(mark, now)`

## Phase 3: User Story 1 - Fast-forward a test career to a point in its calendar (P1)

**Goal**: an admin runs a career to a calendar target, one week per call, through the real path.

**Independent Test**: a PGlite career run step by step reaches each target with standings, stats
and the team's full play-by-play.

- [x] T004 [P] [US1] Test then write `packages/league/src/services/fastForward/targetReached/targetReached.ts`: reached and refused targets per data-model.md
- [x] T005 [US1] Test then write `packages/league/src/services/fastForward/fastForwardWeek/fastForwardWeek.ts` (research D1): a regular week with the team's game (kickoff + Sim to End + advance, full play-by-play kept), a bye week, a playoff week the team is out of, the offseason; print each step's time (D5)
- [x] T006 [US1] Test (PGlite) a whole run: week 1 → next season through `fastForwardWeek`, comparing standings and the team's season stats with the stored games, in `packages/league/src/services/fastForward/fastForwardWeek/fullRun.test.ts`
- [x] T007 [P] [US1] Test then write `packages/league/src/services/fastForward/listCareers/listCareers.ts`: active careers with owner username, owner-is-admin, team, year, stage, week, held
- [x] T008 [US1] Test then write the admin actions `startFastForward`, `fastForwardStep`, `cancelFastForward` in `packages/website/admin/server/actions/careers/` per contracts/adminFastForward.md (without the confirmation and event parts, T015–T017)
- [x] T009 [P] [US1] Add `careers` to `packages/website/admin/lib/adminPaths.ts` and the sidebar link in `packages/website/admin/components/adminSidebar/adminSidebar.tsx`
- [x] T010 [US1] Test then write `packages/website/admin/screens/careersScreen/careersScreen.tsx` and `packages/website/app/admin/careers/page.tsx` (list, admin-only)
- [x] T011 [US1] Test then write `packages/website/admin/screens/careerFastForwardScreen/careerFastForwardScreen.tsx` (target picker, start, loop on `fastForwardStep`, week list, cancel, failure message) and `packages/website/app/admin/careers/[careerId]/page.tsx`
- [x] T012 [US1] Mid-build checkpoint: screenshots of `/admin/careers` and a run in progress, shown to the owner before going on
  - 2026-10-28, local stack from this worktree: a Chiefs career went from 2026 week 1 to 2027 week 1 in 22 steps (each 0.3–1.3 s, the run under 12 s). The team's 19 games each have 150–210 plays and both box scores, the 12-3-1 record matches the games, and 608 players have season stats; the mark was cleared at the end. A second run (2027 to the end of the regular season) showed the owner the waiting screen and sent them back to the Central when it ended.
  - Found: the #1 seed's Wild Card bye was listed as "Fora dos playoffs". `fastForwardWeek` now reads the team's seed and playoff finish; covered in `fastForwardWeek.test.ts` (fails without the fix).

## Phase 4: User Story 2 - The owner cannot play while it runs (P1)

- [x] T013 [US2] Test then add `fastForwarding` to `packages/league/src/services/career/readActiveCareer.ts` (and `ActiveCareer` in `types.ts`), computed with the lapse
- [x] T014 [US2] Test then refuse `career_busy` in `packages/website/game/server/actions/playerAction.ts` (code in `types.ts`) and redirect held careers to `/play/updating` in `packages/website/game/server/session/requirePlayer.ts`; write `packages/website/game/screens/careerUpdatingScreen/careerUpdatingScreen.tsx`, `packages/website/app/play/updating/page.tsx` and its path in `packages/website/game/navigation/gamePaths.ts`

## Phase 5: User Story 3 - A failure leaves the career usable (P2)

- [x] T015 [US3] Test that a step failing mid-run clears the mark, leaves the last closed week and no game in progress, answers the week and the error, and that a new run continues, in `packages/website/admin/server/actions/careers/fastForwardStep.test.ts`

## Phase 6: User Story 4 - Confirmation and the event (P2)

- [x] T016 [US4] Test then require `confirmOwner` for a non-admin owner in `startFastForward` and the typed confirmation in the run panel
- [x] T017 [US4] Test then add `admin_career_fast_forwarded` to `packages/website/lib/analytics/eventProperties.ts` and `eventCatalog.ts` (`offDashboard`), and send it once per run for `reached`, `failed`, `cancelled` and, at the next start, `abandoned`

## Phase 7: Polish

- [x] T018 Run the full suite (`yarn test`), `yarn typecheck`, `yarn lint`, prettier on touched files
  - 2026-10-28: `yarn test` green (backend 696, engine 939, league 585, website 1916, and the rest), typecheck and lint clean.
- [x] T019 Run quickstart.md (automated part, and the manual part on the local stack) and record results here
  - Automated: the commands above, green.
  - Manual, 2026-10-28, local stack from this worktree, a Chiefs career of the local admin and a Bills career of a second invited account (`ff_owner`):
    1–2. Careers listed with owner, admin badge, year and week. Pass. 3. "Até fechar a semana 3" on the Bills career: weeks 1–3 listed one by one with results, the career stopped at week 4. Pass. 4. During a run to the end of the regular season the owner saw the waiting screen and went back to the HQ when it ended; the run stopped at the Wild Card week with seeds. With the hold placed mid-game, the owner's next play was refused ("Your career is being updated…", game paused, no play saved); after the hold was lifted the owner pressed PLAY and the game went on. Pass. 5. Run to the next season: 2027 week 1. Pass. 6. The team's 19 games of 2026 have 150–210 plays and both box scores each; record and player season stats match. Pass (checked in the database). 7. A hold 4 minutes old: the owner's HQ opens normally. Pass. 8. Bills career: a wrong username and an empty one are refused, `ff_owner` starts the run. Pass. 9. Covered by `fastForward.test.ts` (`serverEventsForTest`); the local stack sends nothing to PostHog.
    - Also: a run on a career whose week game is in progress is refused ("O jogo da semana 4 está em andamento…") and leaves no hold.
  - Changed after the checkpoint: the waiting screen uses the game's theme and the game's English, like the rest of `/play`, and the busy message drops its final period (the paused banner adds one).

## Dependencies

- T001–T003 block everything. T004, T007 and T009 run in parallel after them.
- T005 → T006; T005 + T004 → T008 → T011; T010 needs T007 and T009.
- US2 (T013–T014) needs T003 only. US3 and US4 need T008.
- T012 after T011; T018–T019 last.

## Implementation Strategy

Foundation, then US1 to the checkpoint (T012), then US2, US3, US4, polish.
