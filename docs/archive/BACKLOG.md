# Backlog

## [FIXED 2026-09-03] Circular dependency: simulation/gameState/classWrapper.ts ↔ gameState.ts

**Reported:** 2026-07-19 (during Nyquist validation of Phase 1)
**Status:** Fixed — `lint:arch` is green and wired into `.husky/pre-push`

### Problem

`yarn lint:arch` (dependency-cruiser) reported exactly one `no-circular` violation:

- `packages/backend/src/simulation/gameState/gameState.ts:69` — `export { GameState } from './classWrapper';`
- `packages/backend/src/simulation/gameState/classWrapper.ts:21` — `import { createGameState, createGameStateFromJSON } from './gameState';`

The two files imported each other. It worked at runtime (no TDZ crash because only
functions/classes crossed the boundary), but violated the Phase 1 "no circular dependencies"
guarantee and kept `lint:arch` permanently red.

### Fix

Extracted `createGameState` and `createGameStateFromJSON` into a third module
(`packages/backend/src/simulation/gameState/factories.ts`) that both `gameState.ts` and
`classWrapper.ts` import from. This breaks the cycle because:

- `gameState.ts` re-exports from `factories.ts` and `classWrapper.ts` (no import from classWrapper)
- `classWrapper.ts` imports from `factories.ts` (not from gameState.ts)

`lint:arch` now passes (0 violations, 680 modules, 1454 dependencies cruised).
Wired `yarn lint:arch` into `.husky/pre-push` so regressions are caught before push.

---

## Architectural limits not enforced by tooling (controllers/services size, no db in controllers) — deferred to cleanup phase

### Problem

Phase 2's structural goals are not enforced by any automated check, and current code
violates them: `scheduleController.ts` is 1,760 lines with 19 raw `db.*` calls
(STYLE_GUIDE.md caps controllers at 200 lines and forbids business logic in controllers);
`backgroundGameSimulationFacade.ts` is 1,473 lines (services cap: 150). Seven controllers
outside Phase 2's scope (franchise, gameSettings, games, onboarding, playerStats,
userProfile, userTeam) also bypass repositories with direct `db.*` calls.
`.dependency-cruiser.cjs` has no rule that would catch a controllers→db import.

Behavior is fully covered by the (green) backend test suite — this is enforcement debt,
not a functional bug. Decision recorded 2026-07-19 during Nyquist validation of Phase 2:
adding the rules now would be permanently red, so enforcement is deferred until the
violating files are split (Phase 5 / a dedicated cleanup phase). When that happens: add a
depcruise `forbidden` rule (`controllers → db/schema`) and consider a max-lines lint rule.

---

Known issues that are understood but deliberately deferred — not urgent enough to fix
immediately, but documented so they aren't lost. Add new entries at the top.

---

## [FIXED 2026-09-03] Creating ANY season (including test-run seasons) auto-pins it as "current"

**Reported:** 2026-07-18 (discovered while investigating the "stuck on Week 1" bug)
**Status:** Fixed

### Problem

`createSeason` (`POST /schedule/season`,
`packages/backend/src/controllers/scheduleController/scheduleController.ts`) always sets the
newly created season as `game_settings.currentSeasonId` — "Automatically set the newly created
season as the current season." This is correct for the user's own "Start New Season" button,
but the exact same endpoint is called by `tests/multi-week-sim.spec.ts` (and likely other
E2E/validation specs) to create disposable seasons named `SimVal ####`/similar for testing.
Running that test against this shared dev DB silently hijacks whichever season the user was
actually playing — their real season stays intact but abandoned/unpinned, while the app now
shows a randomly-named, freshly-created test season as "current."

This is what caused the "SimVal 46844" / duplicate-season confusion this session: the user's
real, long-running franchise season (`season-2026`, Green Bay 3-2 through week 6) got replaced
as "current" by a test-run leftover at some point before this conversation started. The DB has
**30 seasons** total, most of them `SimVal`/`Guard` test leftovers, evidence this has likely
happened before.

### Fix

Added a `setAsCurrent` parameter to `POST /schedule/season` (defaults to `false`). The endpoint
now only pins the newly created season as `game_settings.currentSeasonId` when `setAsCurrent: true`
is explicitly passed.

- **Real UI flows** (`dashboard.tsx` "Start New Season", `scheduleView.tsx` "Create Season") now
  pass `setAsCurrent: true`, so they continue to pin the new season as current.
- **Test/E2E scripts** (like `multi-week-sim.spec.ts`) do NOT pass `setAsCurrent`, so they no
  longer hijack the user's real franchise season.

Regression tests added to `scheduleController.test.ts`:

- `should NOT set currentSeasonId when setAsCurrent is false or omitted`
- `should set currentSeasonId when setAsCurrent is true`
- `should create gameSettings if it does not exist when setAsCurrent is true`

---

## [FIXED 2026-07-18] Safety scoring crashed instant/background game simulation ("No possession established"), blocking advance-week

**Reported:** 2026-07-18 — user's game ended, background games ran, then "Error advancing week"

### Problem

Backend log showed a 500 from `POST /schedule/game/:id/simulate`:

```
Error: No possession established
    at Object.applyPlayResult (.../gameState/methods/playHandling.ts:24:13)
    at simulatePossession (.../matchEngine/matchEngine.ts:431:17)
```

followed later by `advance-week` returning 409: "15 game(s) in week 1 are still in progress."
The crashed game (a background matchup, not the user's own) never reached `completed`, so it
permanently blocked week advancement.

### Root cause

A **safety** (offense pushed back into its own end zone) is detected inside
`GameState.applyPlayResult` from the resulting field position — not flagged upfront on the
play `outcome`. Handling it calls `prepareKickoff(state, false)`
(`packages/backend/src/simulation/gameState/helpers.ts`), which sets `state.possession = null`
in preparation for the ensuing free kick. But `MatchEngine`'s drive loop only ended the drive
(`driveEnded = true`) after touchdown, turnover, or 4th-down failure — **not** after a safety.
So the loop immediately tried to generate and apply another play with `state.possession` now
`null`, throwing `"No possession established"`.

This existed in **both** MatchEngine implementations in
`packages/backend/src/simulation/matchEngine/matchEngine.ts`: the functional
`createMatchEngineInstance` (used by `simulateGame`/`simulateGameQuick`, the real production
entry points — confirmed by the crash's own stack trace) and the separate, `@deprecated`
class-based `MatchEngine` (still live-reachable via `routes/simulation.ts` /
`SimulationService`, so fixed too rather than left as a landmine).

Safeties are rare (~1 per several dozen games), which is why this had never surfaced despite
the engine having presumably run thousands of times.

### Fix

After `applyPlayResult(outcome)` in both implementations' drive loops, check
`gameState.getState().isKickoff` (the flag `prepareKickoff` sets) and end the drive if true —
mirroring the check `simulateHalf()` already used to detect when a kickoff needs to run next.

Added two regression tests to `matchEngine.test.ts` (one per implementation): fuzz across
3000 seeds asserting `simulate()` never rejects. Verified each test actually catches the bug
by temporarily reverting its corresponding fix — both failed immediately with the exact
`"No possession established"` error before the fix, passed after. Full backend suite green
after (73 files / 927 passed, 3 skipped — same skip count as before).

### Not addressed

Whichever specific background game crashed during the report never got backfilled — the user's
season was reset separately around the same time, so there was nothing stale left to fix up.
If a similarly-stuck `in_progress`/never-completed game is ever found again, check whether it
predates this fix (needs manual re-simulation) or postdates it (would indicate a different bug).

---

## [FIXED 2026-07-18] AI Decision Maker required a manual "Resume" click

**Reported:** 2026-07-18
**Status:** Fixed — root cause addressed, not just the toggle-time band-aid

### Problem

With "AI decides" mode ON, the live game visibly paused (the "Resume" button appeared) on
every 4th-down decision instead of resolving itself seamlessly. A same-day partial fix
(force-resume on toggling AI while paused) only masked the symptom — confirmed still
happening in a real playthrough (game `8d85d924-fe29-4c7e-a418-383ad5a63fa9`): the backend
log showed a gap in `/play` requests until the user re-touched the AI toggle.

### Root cause

`isPaused: true` was set **unconditionally** at the two live-path sites in
`packages/frontend/src/lib/gamePlay.tsx` that create a 4th-down tactical prompt, regardless
of whether `aiDecisionMaker` was already on:

- The look-ahead at the end of `executePlayAsync` (predicts the _next_ play will need a
  decision and pre-pauses so the UI shows the prompt immediately).
- The top-of-function "go for it" branch in `executePlayAsync` (fallback safety net for the
  same situation).

`scheduleNextPlay()` refuses to schedule the next play whenever `isPaused` (or
`isAwaitingDecision`) is true — so the look-ahead site was the one actually halting the loop.
A separate `useEffect` was supposed to auto-resolve the prompt ~500ms later, but by then the
loop had already stopped and the user saw "Resume".

### Fix

1. Extracted the AI decision heuristic out of the component into a pure, unit-tested function
   — `packages/frontend/src/lib/makeAiTacticalDecision.ts` (was a `useCallback` named
   `makeAiDecision` inline in `gamePlay.tsx`). Tests: `makeAiTacticalDecision.test.ts`.
2. At both prompt-creation sites, check `aiDecisionMaker` **before** deciding to pause:
   - Look-ahead site: if AI is on, call `makeAiTacticalDecision` inline and store the result
     as `pendingTacticalDecision` on the same `setState` — the existing
     `pendingTacticalDecision` consumption path at the top of `executePlayAsync` then applies
     it on the very next call with zero pause, reusing plumbing that already existed for
     user-submitted decisions.
   - Top-of-function fallback site: same check, resolves inline as a safety net for any case
     the look-ahead didn't already catch.
   - If AI is off, behavior is unchanged (still pauses and shows the prompt to the user).
3. Left the toggle-time force-resume in `toggleAiDecisionMaker` in place as a safety net for
   genuinely-manual pauses (e.g. user paused, then turns AI on) — unrelated to this bug but
   still correct.

Verified: `isPaused` is now only ever set to `true` by this path when `aiDecisionMaker` is
off, matching the desired behavior ("only a deliberate, forced pause should show Resume").

Related: `ai-decision-maker-resume-bug` memory (Claude's project memory).

---

## Background week-sim was silently skipping every other game (dashboard stuck on "Week 1")

**Reported:** 2026-07-18
**Status:** Fixed same day — two separate bugs, second one found after the first fix didn't
resolve it in a real playthrough

### Update: first fix was necessary but not sufficient

After shipping the `parseWeekGamesResponse` fix below, the user ran another game and the
dashboard was STILL stuck on "Week 1" (final score of that game: SF 9, GB 7). Investigation
found a second, unrelated bug in the same area:

`GET /schedule/week/:week` (`getWeekSchedule`,
`packages/backend/src/controllers/scheduleController/scheduleController.ts`) resolved "current
season" with `db.select().from(seasons).orderBy(desc(seasons.year)).limit(1)` whenever no
`seasonId` query param was passed. `liveGameBroadcast.tsx`'s `handleViewStatusComplete` never
passes one. The DB has **30 seasons** — the user's actual active season plus dozens of
throwaway seasons created by automated validation/test runs (names like "SimVal 46844", "Guard
100333"), each with a large **pseudo-random `year` value** used as a unique-ish test id, not a
real chronological year. `orderBy(desc(year))` therefore picked essentially a random unrelated
season — usually one from an old test run whose week-1 games were already all `completed` — so
the "simulate the rest of this week" loop correctly found 0 games to simulate for THAT
(wrong) season, while the user's actual season's other 15 week-1 games sat untouched forever.

This exact anti-pattern (`orderBy(desc(seasons.year)).limit(1)` as a "get current season"
fallback, without first checking `game_settings.currentSeasonId`) was copy-pasted across **13
other call sites** in `scheduleController.ts` and `standingsController.ts` — standings,
rankings, player stats, playoff seeding/bracket, team schedule, live-status polling, and the
week-background-sim trigger itself (`simulateWeekBackgroundGames`,
`startBackgroundSimulation`) were all silently capable of operating on the wrong season
whenever no explicit `seasonId` was passed.

**Fix:** extracted the correct precedence (explicit id → `game_settings.currentSeasonId` pin →
last-resort latest-by-year) into `packages/backend/src/services/season/resolveCurrentSeasonId.ts`
and replaced all 13 broken call sites with it. `getCurrentSeason` itself already had the
correct precedence inline and didn't need to change. Updated 4 `scheduleController.test.ts`
mocks whose expected DB-call sequence changed (an extra `game_settings` lookup now happens
before the `seasons` fallback). Full backend suite green after (73 files / 925 passed).

**Not addressed**: the 30-season test-data pollution itself (leftover validation-run seasons)
is not cleaned up — this fix makes season resolution correct regardless of how many such
seasons exist, but a cleanup pass could still be worth doing separately if it keeps growing.

### Problem

The dashboard's season-progress card stayed on "Week 1" forever, no matter how many weeks
were actually advanced (`seasons.current_week` in the DB was correctly `3`, but the UI never
reflected it).

### Root cause

`GET /schedule/season/current` deliberately computes "current week" as _the earliest week
that still has any `scheduled` game_ (not `seasons.current_week` directly — see the comment
in `getCurrentSeason`, `packages/backend/src/controllers/scheduleController/scheduleController.ts`).
That's correct by design — except the 15 other games in each week (everything besides the
user's own game) were never actually being simulated when the user's game ended, so they sat
`scheduled` forever and every week after week 1 inherited the same stuck "Week 1" reading.

The actual bug: `handleViewStatusComplete` in
`packages/frontend/src/components/liveGameUi/liveGameBroadcast.tsx` fetches
`GET /schedule/week/:week`, which responds with `{ success, data: { week, games, count } }`.
The code read `weekGamesData.data` directly and treated it as the games array — it's
actually the wrapper object, so `.length` was `undefined` and `Array.isArray(...)` was
`false`. The "simulate the rest of this week's games" loop always ran over an empty list
(console showed `Found undefined total games, 0 to simulate`), so nothing but the user's own
game ever got marked `completed`, `advance-week` kept incrementing `seasons.current_week`
regardless, and the games table accumulated more and more permanently-`scheduled` games every
week.

### Fix

Extracted the parsing into `packages/frontend/src/lib/parseWeekGamesResponse.ts` (pure,
unit-tested — `parseWeekGamesResponse.test.ts` includes the exact regression shape) and used
it in `liveGameBroadcast.tsx` instead of the inline logic.

### Not addressed by this fix

The **15 games per week that already got stuck as `scheduled`** in seasons played before this
fix (weeks 1 and 2 of season `b470c37c-...` at minimum) are not retroactively simulated — this
fix only prevents the bug going forward. If old seasons need their backlog of stuck games
cleared, that's a separate one-off data-fix task, not something to infer from this entry.
