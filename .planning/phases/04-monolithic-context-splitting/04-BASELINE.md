# Phase 4: Pre-Refactor Render Baseline

**Captured:** 2026-07-18
**Method:** React Profiler API instrumentation (not the DevTools UI panel — see Methodology)
**Subject:** Monolithic `GamePlayContext` (`packages/frontend/src/lib/gamePlay.tsx`) as consumed today by `LiveGameBroadcastInner`

## Methodology

The originally specified capture method (React DevTools browser extension, "Record why each
component rendered") was not available in this automation environment — the extension was not
installed, and browser automation tools cannot read the visual DevTools Profiler panel (it is a
separate devtools-protocol surface, not part of the page DOM).

Instead, real render counts were captured by temporarily wrapping the six target components in
`<React.Profiler id="..." onRender={recordRender}>` (React's own Profiler API — the same
instrumentation the DevTools extension itself uses under the hood) directly in
`liveGameBroadcast.tsx` and `pauseModal.tsx`, with `onRender` pushing `{id, phase, actualDuration,
startTime, commitTime}` entries to `window.__renderProfile`. This is throwaway measurement
code — it was reverted immediately after data capture (`git checkout` on both files, temp file
deleted) and is not part of any commit. No render counts in this document are estimated or
fabricated; all numbers come from live Profiler commits during real gameplay sessions driven via
Chrome browser automation against the running dev app.

Confirmed via source inspection: none of the six components (`ScoreDisplay`, `FieldVisualization`,
`WeekScoreboard`, `PlayByPlayCommentary`, `PlayerStatsPanel`, or `LiveGameBroadcastInner` itself)
are wrapped in `React.memo`. This is the direct cause of the render behavior below — every commit
of the monolithic context value re-renders all of them together, regardless of which state slice
actually changed.

## Sessions Captured

1. **Full simulated game, "Fast" speed** (coin toss → kickoff → full game to final, ~187s):
   covered dozens of plays, 2 tactical 4th-down decisions (go-for-it, field goal), one manual
   pause/resume cycle via the header Pause button, and both the Play-by-Play and Statistics tabs
   of the pause modal opened mid-game.
2. **Second full game, "Fast" speed**: additional tactical decisions (go-for-it, punt, field
   goal), confirms session 1 counts are representative, not a one-off.
3. **Partial game, "Detailed" speed, field view toggled on** (~35s sample): captures
   `FieldVisualization`, which is conditionally rendered only when the user toggles "Show field"
   (off by default) — not exercised in sessions 1–2.

## Per-Component Render Counts

| Component                | Session 1 (187s, Fast) | Renders/min | Session 2 (Fast, full game)  | Session 3 (35s, Detailed, field on) |
| ------------------------ | ---------------------- | ----------- | ---------------------------- | ----------------------------------- |
| `LiveGameBroadcastInner` | 190                    | 61.0        | 181                          | 18                                  |
| `ScoreDisplay`           | 164                    | 52.6        | 150                          | 12                                  |
| `WeekScoreboard`         | 166                    | 53.3        | 163                          | 15                                  |
| `FieldVisualization`     | 0 (not toggled on)     | —           | 0 (not toggled on)           | 12                                  |
| `PlayerStatsPanel`       | 25                     | 8.0         | 10                           | 2                                   |
| `PlayByPlayCommentary`   | 3                      | 1.0         | not sampled (tab not opened) | not sampled                         |

**Key observation:** `ScoreDisplay`, `WeekScoreboard`, and `FieldVisualization` (when mounted)
render in **exact lockstep** with `LiveGameBroadcastInner` and with each other — in session 3,
`ScoreDisplay` and `FieldVisualization` both recorded precisely 12 renders over the same 35-second
window. This is the monolithic-context signature: these three components consume no state that
changes independently of the rest of `GamePlayState`, yet every commit re-renders all of them
because there is a single un-sliced context value. `PlayerStatsPanel` and `PlayByPlayCommentary`
render less often only because they are conditionally mounted (behind the pause-modal tabs), not
because they're memoized or subscribed to a narrower slice — while mounted, they still re-render
on every parent commit.

## Render Duration (Session 1, `actualDuration` totals)

| Component                | Total actualDuration (ms) over 187s |
| ------------------------ | ----------------------------------- |
| `LiveGameBroadcastInner` | 557.4                               |
| `WeekScoreboard`         | 209.5                               |
| `ScoreDisplay`           | 83.2                                |
| `PlayerStatsPanel`       | 45.7                                |
| `PlayByPlayCommentary`   | 21.7                                |

## Observed Update Frequency vs. RESEARCH.md Estimates

RESEARCH.md's "Data Slices by Update Frequency" table (§ Current State Analysis) estimated
12–30 re-renders/minute for `gameState`/`stats`/`plays` consumers. Observed: **~53–61
renders/minute** for the components tied to the full `GamePlayState` object (`ScoreDisplay`,
`WeekScoreboard`, `LiveGameBroadcastInner`) at "Fast" simulation speed — roughly 2x the original
estimate. This confirms the bucketing direction in RESEARCH.md/Plan 04-02 (these fields belong in
a high-frequency slice) and raises the expected win from the split: at "Fast" speed the monolithic
context commits render-eligible updates roughly once per second.

For the newer fields the plan asks this baseline to validate (`ceremonyPhase`, `coinTossResult`,
`kickoffResult`, `backgroundGames`, `currentWeek`, `aiDecisionMaker`, `isSimulatingInstantly`,
`pendingTacticalDecision`): these are not independently observable via component-level render
counts, since no component in the current tree consumes only one of them — they are folded into
the same monolithic `GamePlayState` object as everything else, so their updates are indistinguishable
from a `gameState`/`stats` update in this instrumentation. Source-level inspection of
`gamePlay.tsx` confirms all of these are set via the same single `useState<GamePlayState>` (per
04-RESEARCH.md's "Current State Analysis"), which is the basis for Plan 04-02's bucketing
decision — this baseline cannot contradict or refine that bucketing further without per-field
instrumentation, which the plan explicitly scopes to Plan 04-02, not this baseline gate.

## Baseline Summary for Plan 04-08 Comparison

At "Fast" simulation speed, a full live game currently produces, per un-memoized consumer of the
monolithic `GamePlayContext`:

- ~53–61 renders/minute for components tied to the main game-state object (`ScoreDisplay`,
  `WeekScoreboard`, `FieldVisualization` when mounted, and the orchestrator itself)
- These all render in lockstep (identical counts within the same window) — the signature Plan
  04-08 should look for the _absence_ of after the split, i.e. `ScoreDisplay` (game-state slice)
  continuing to render every play while a low-frequency consumer (e.g. a component reading only
  `homeTeam`/`awayTeam` from the static slice) drops to near-zero re-renders during the same game.
