# Research: Team Aggressiveness, with a Coach's Choice and a Redesigned ESC Menu

Each decision has the choice made, why, and what was not taken. The spec's Clarifications are not repeated; these decisions settle what the spec delegated to the plan.

## D1. The level's names and scale

- **Decision**: three values in code, events and storage: `conservative`, `balanced`, `aggressive`. The coach's choice adds `auto`. The screen says Conservador, Equilibrado, Agressivo and Automático. Internally the level is an index 0, 1, 2 so the shift can be added and clamped.
- **Rationale**: English tokens match the code and the measurement events (spec, Measurement). The spec fixed three levels (Clarifications).
- **Alternatives considered**: Portuguese tokens in storage (mixes languages in the database and in PostHog); five levels (the spec rejected it, hard to read on a scoreboard).

## D2. The automatic level: starting point and shift

- **Decision**: `automaticLevel = clamp(base + shift, 0, 2)`, a pure function of `(roster, scoreDiff, quarter, timeRemaining)`.
  - `scoreDiff` is the team's points minus the opponent's, so it does not depend on who has the ball (FR-006, FR-010).
  - `base` is the roster's starting point (D5).
  - `shift` is in `-2..+2`, from the table in D3.
- **Rationale**: a shift of two reaches either extreme from any starting point, so "trailing by 10 with 4:00 left is agressivo" and "leading by 10 is conservador" hold for every team (spec scenarios 1 and 2), while the roster still decides the cases in between (a run-strong team trailing by 6 with 4:30 left only reaches equilibrado). One number added to one number is easy to test as a table and to explain.
- **Alternatives considered**: a lookup table by team profile and situation (larger, hard to cover); a continuous "urgency" number mapped to levels (harder to test the boundaries, and the engine needs three levels anyway); the engine working out the level itself (the engine has no roster-profile or coach concept, and the spec splits the work the other way).

## D3. Thresholds: deficit and lead against quarter and clock

- **Decision**. Time left is read in game seconds for regulation (quarters 1 to 4). Bands:

  | Band          | Reads as                            |
  | ------------- | ----------------------------------- |
  | `firstHalf`   | quarters 1 and 2                    |
  | `third`       | quarter 3                           |
  | `fourthEarly` | quarter 4 with more than 300 s left |
  | `fourthLate`  | quarter 4 with 121 to 300 s left    |
  | `closing`     | quarter 4 with 120 s or less left   |

  Buckets by the absolute point difference: `oneScore` 1 to 8, `twoScores` 9 to 16, `threeScores` 17 or more. Shift magnitude by band and bucket:

  | Band          | oneScore | twoScores | threeScores |
  | ------------- | -------- | --------- | ----------- |
  | `firstHalf`   | 0        | 0         | 0           |
  | `third`       | 0        | 0         | 1           |
  | `fourthEarly` | 0        | 1         | 2           |
  | `fourthLate`  | 1        | 2         | 2           |
  | `closing`     | 2        | 2         | 2           |

  The sign is positive for the team that trails (toward agressivo) and negative for the team that leads (toward conservador). A tied game has shift 0 in every band.

- **Rationale**: the buckets are the football counting of scores (8 is one score with a two-point try, 16 is two, 17 is three), which explains the table to a player. The magnitudes grow as the clock shrinks and as the gap grows, as FR-007 asks ("the bigger the deficit and the less time left, the sooner"). The first half has no pressure on purpose: nobody changes style in the first quarter, and spec scenario 3 asks for the roster's starting point in a tied early game. The table is symmetric, because the issue describes both teams ("quem está ganhando segura a bola").
- **Alternatives considered**:
  - A separate two-minute rule at the end of the first half. The issue speaks of the end of the game; the half's end is another rule and another set of tests, so it is not built. It can be one more band later.
  - Making the leader's shift smaller than the trailer's (the leader has the stronger incentive to run the clock only in the last minutes). The symmetric table is simpler, and the engine already kneels and runs the clock on its own in the last minutes.

## D4. Whether the level is held for a few plays

- **Decision**: no hold. The function is evaluated at each snap and nothing about it is stored beyond the coach's choice.
- **Rationale**:
  - The input is the team's own score difference, which does not change when the ball changes sides, and the clock only moves forward. For a fixed score the level can step toward an extreme once per band and never come back. It changes again only when the score changes, and then it should.
  - A hold needs stored state (the level and the play it began), which is more to persist, to migrate and to test, and it puts the byte-identical guarantee at risk.
  - The notice does not flicker because of how it is raised (D12): once per change that arrives with a play, shown for 5 seconds, a second change replaces the first, and an unchanged level raises nothing.
- **Alternatives considered**: hold a level for three plays (a stored counter in the situation); hysteresis on the thresholds (a band edge that is different going up and going down: harder to read and to test, for a flip that cannot happen without a score change).

## D5. The roster's starting point

- **Decision**: from `SimulationTeamRoster` (the worker's `sharedHomeRoster` and `sharedAwayRoster`, the instant game's prepared rosters), read through `starters` and `players` by id and `overallRating`:
  - `passScore = (2 x QB + WR1 + WR2) / 4`
  - `runScore = (2 x RB1 + mean(LT, LG, C, RG, RT)) / 3`
  - `tilt = passScore - runScore`
  - `overallEdge = 0.25 x (mean overall of all 22 offensive and defensive starters - 70)`
  - `startScore = tilt + overallEdge`; at least `+3` is aggressive, at most `-3` is conservative, otherwise balanced.
  - Nothing is read when the roster or a starter is missing: the base is balanced (the spec's edge case).
- **Calibrated values (T018)**: the 32 real rosters average an overall of about 82 with a spread of about one point, so the provisional `70` put almost every team on the aggressive side (47 %). The constants are now `82` and `1.75`: 8 teams (25 %) start aggressive, 6 (19 %) conservative and 18 (56 %) balanced. The shape is unchanged.
- **Rationale**: the spec asks for pass against run strength and the overall rating (FR-008). A passing team starts more willing to throw; a stronger team trusts itself a little more. `70` and `3` were the first guess; a calibration test over the 32 real rosters (T018) fixed the two constants so that between about 15 % and 35 % of the teams start on each extreme and the rest are balanced. Only those constants move; the shape stays.
- **Alternatives considered**: a stored coach profile (no coach entity in the schema; the spec decided against it); the opponent's roster as input (breaks "the same roster profile starts the same", scenario 3); play-by-play tendencies from the season's stats (needs queries inside a snap).

## D6. Overtime

- **Decision**: the clock rules read the overtime period as its own period (`quarter >= 5`, the existing code already caps it at 5 for the engine's clock). Trailing in overtime is +2 at any time. Leading is -1, and -2 with 120 s or less left in the period. Tied is 0.
- **Rationale**: in overtime a trailing team must score, whatever the clock says. A leading team (after a first-possession score) holds the ball, harder at the end. A tied overtime has no reason to move.
- **Alternatives considered**: reading the overtime clock as the 4th-quarter bands (the period is 10 minutes; "late" would never fire in the first 8); no overtime rules (a trailing team in overtime would play as in the first half).

## D7. Where the level enters, one place per kind of call

- **Decision**:
  - `chooseBackgroundPlay(worker)` passes `levelInForce(worker, worker.possession)` to the engine's play caller. This one call covers the player's `auto` plays, the opponent's plays, the week's background games, and the server's 4th-down choice when the client sends `auto` (FR-012, FR-014).
  - `chooseConversionPlay(worker)` passes it too, so a "go for it" play the coach picked is chosen like the level's other plays (only if the engine release takes it; absent it is today's call).
  - The instant games go through `simulateGame`, the only door (`simulateGameQuick`, the week close and the "simulate" action all end there), with a resolver built from the two prepared rosters (D8).
  - `LivePlayView.aggressiveness` is set in `playLivePlay` where the response is built, before the state moves, so it is the level the offense played at; `playSnap` copies it to `play_called`.
- **Rationale**: one call site per kind of play, no duplicated rule. The play's own view carries the level it used, so the event cannot disagree with the call.
- **Alternatives considered**: computing the level in the website and sending it with the snap (breaks constitution IV: the client would invent state; and the week's background games have no client).

## D8. The instant game's level: a per-snap resolver

- **Decision**: the engine's whole-game options take `aggressiveness?: (situation) => Level`, where `situation` is `{ team: 'home' | 'away', quarter, timeRemaining, scoreDiff }` for the offense about to snap. `instantLevelResolver(homeRoster, awayRoster)` returns it, using `automaticLevel`.
- **Rationale**: the level moves during the game and only the engine's loop sees each snap's score and clock. The league keeps the rule and the engine keeps the effect, so the rule lives in one place for live and instant games.
- **Alternatives considered**: a fixed level per team for the whole game (cannot show the score effect); the engine receiving rosters and working out the level (duplicates the rule in the private repository, and the two would drift).

## D9. Storing the coach's choice, and when it applies

- **Decision**: `situation.coachLevels?: { home?: Level; away?: Level }`. The choice `auto` removes the side's key. The server method `setCoachLevel(gameId, side, choice, clientSnap)` runs in one transaction with `lockLiveGame`, updates only the situation (`saveSituation`, which keeps `snap`, `answer` and `rosters`) and never changes the snap number.
  - It applies to the first play the server has not called yet: the next call reads the situation under the same lock.
  - It answers `appliesFromNextPlay = savedSnap > clientSnap`, true when the server already called the play the client has not yet shown (FR-020).
- **Rationale**: not bumping the snap number keeps the next snap the client already asked for valid (a bump would turn it into a stale snap and a catch-up). One map by side is enough for one human per game (`teamGame` already refuses a game against a club held by another member), and the opponent's key is never written (FR-019). `applySituation` copies the key onto the worker like the other fields, so "Sim to end" and a reload keep it with no new code (FR-018).
- **Alternatives considered**: a column in `live_games` (needs a migration, the spec asks for none); a new snap number for the change (stale prefetch); a stored single `coachLevel` without side (breaks if the player's side changes meaning, and spectators).

## D10. A choice before the game has started, and after it has ended

- **Decision**: before the opening kickoff there is no `live_games` row, so the action answers `not_allowed` ("The game has not started") and the control is disabled until the game is under way. A finished game answers `game_over`. Both leave the old level on screen.
- **Rationale**: the spec's edge cases name only a refused choice for a finished game or another player's game. A game with no saved situation has nowhere to keep the choice, and the menu cannot open during the coin toss and kickoff ceremony anyway.
- **Alternatives considered**: create the row at the first choice (a second writer of a live row, with its rosters and seeds, for no gain); keep the choice client-side until the kickoff (the client cannot keep what the server must hold).

## D11. Keeping the seeded snapshots

- **Decision**: the facade takes `aggressiveness: 'automatic' | 'off'`, default `'automatic'`. `'off'` marks every worker (`worker.aggressivenessOff`) so `chooseBackgroundPlay` passes no level: today's calls. The two existing seeded tests (`seededLiveGame.test.ts`, `seededCareerInjuries.test.ts`) build the facade with `'off'` and keep their snapshot files untouched. A new seeded test with the default writes its own snapshot, reviewed once.
- **Rationale**: with automatic levels a trailing team late in a seeded game now plays differently, so the old snapshot cannot hold for the default mode. The proof of FR-002 and FR-033 is that "no level" still reproduces the old bytes.
- **Alternatives considered**: regenerating the old snapshots (loses the proof; the diff is large and unreadable); setting the coach's choice to `balanced` for both teams (the opponent cannot be fixed by the coach, and a test-only back door would be worse than a named option).

## D12. The notice

- **Decision**: a hook `useLevelNotice` watches the levels the server sent with each play result (not the ones from the choice action) and raises one notice per team whose level changed: "TB passou para Agressivo (modo Automático)", or "... (nível fixo)" when the level changed while fixed. It shows 5 seconds, a newer notice replaces an older one, nothing shows for the first levels read (a reopened game or a catch-up), and nothing for an unchanged level. A change made by the coach in the menu is not announced: the player just made it, the menu confirms it and the chip shows it.
- **Rationale**: FR-022 asks that the screen say a change once. The change that needs saying is the one the player did not cause. Raising the notice from the choice action would show it under the dimmed menu and say it twice.
- **Alternatives considered**: announcing the coach's own picks too (shown behind the open menu for most of its 5 seconds); a toast outside the scoreboard (the board puts it on the scoreboard). The owner confirms this reading (report).

## D13. The client's auto-punt (FR-015)

- **Decision**: one function `shouldAutoPunt(yardsToGo, distance, level)` in `lib/gamePlay/autoPunt.ts`, true when `yardsToGo > 50 && distance > 2 && level !== 'aggressive'`. Both places in `executePlayAsync.ts` that hold the rule (the snap, and the next-snap prompt check) call it with the user team's level from the server's last `gameState.aggressiveness`. With no level (an older state) it is today's rule.
- **Rationale**: "conservador and equilibrado punt as today; agressivo asks" (FR-015). One function removes the duplicated condition. The level read is the server's, so the client invents nothing (FR-024).
- **Alternatives considered**: a stricter rule for conservador (punting more often than today; the spec says it keeps today's); computing the level on the client (breaks FR-024).

## D14. Opening the menu from a button, and counting the opening

- **Decision**: `useBroadcastUiState` gains `openPauseMenu(trigger)`, which does what ESC does today (pause if playing, then ask the menu to open). ESC calls it with `'esc'`, the new "Menu" button with `'button'`, and the existing auto-open on a 4th-down prompt with `'fourth_down'`. One small effect sends `live_pause_menu_opened` when the menu goes from closed to open, with the trigger kept in a ref.
- **Rationale**: one open path means one place that counts it, and the phone gets the exact behaviour of ESC, including "the game pauses while it is open".
- **Alternatives considered**: counting in the keyboard handler (misses the button); two separate open paths (the button and ESC drift).

## D15. Splitting the menu under 200 lines

- **Decision**: `pauseModal.tsx` is the shell (overlay, click outside, layout, tab state, close and resume). Pieces: `pauseHeader`, `aiDecidesSwitch`, `aggressivenessControl`, `aggressivenessNote`, `pauseTabs`, `pauseTabPanels`, `pauseFooter`, each in `pauseModal/components/<name>/<name>.tsx`; props and tab ids in `pauseModal/types.ts`. The Portuguese strings sit with the piece that shows them; the level labels are shared with the scoreboard in `lib/aggressiveness/levelLabels.ts`.
- **Rationale**: FR-029 and the style guide. The tab contents stay exactly as they are (`PlayByPlayCommentary`, `PlayerStatsPanel`, `TacticalPrompts` untouched).
- **Alternatives considered**: one 400-line file (breaks the limit); moving the tab contents too (out of scope).

## D16. Broadcast look and artboard fidelity

- **Decision**: the menu uses the broadcast Tailwind names backed by the `--bc-*` tokens (`bg-broadcast-surface`, `border-broadcast-line`, `text-broadcast-ink`, `text-broadcast-muted`, `bg-broadcast-live` for the selected choice, `text-broadcast-amber` for accents), never raw hex values, so light and dark work as on the live screen. Targets are 44 px on a phone; the four choices are a 2x2 grid below 560 px.
- **Rationale**: the spec says tokens; the boards draw both themes.
- **Alternatives considered**: shadcn tokens (the look the spec asks to leave).

## D17. The level view and the rosters on a read

- **Decision**: `LiveGameStateView.aggressiveness` is `{ home: { level, fixed }, away: { level, fixed } }`, built by `gameLevelsView(worker)` in `formatLiveGameState`. `rebuildLiveWorker` (used by `readLiveGame` and a finished read) also applies the saved rosters, because the starting point needs them and today that read applies only the situation.
- **Rationale**: FR-023: a reopened game shows the levels before the first snap, and the view does not disagree with what the next call will use.
- **Alternatives considered**: sending only the coach's choice and letting the client show "auto" (the level in force would be missing, and the client may not work it out).

## D18. Refusals of the Server Action

- **Decision**: `setAggressiveness` validates the input with zod (`choice` is one of four values, a wrong one answers `invalid_input`), takes the player's side from `teamGame` (another player's game answers `not_allowed`), and maps the facade's errors through `liveChange` (`Game is over` to `game_over`, `Game has not kicked off` to `not_allowed`). The screen keeps the old level for every refusal and says why in Portuguese.
- **Rationale**: the same answer set as `playSnap`, so the screen's handling is known; the control "never shows a level the server does not hold" (spec edge case).
- **Alternatives considered**: a new error code (no screen needs to tell them apart).

## D19. Two quick changes before the server answers

- **Decision**: the hook numbers its requests and applies only the latest answer. The server applies them in the order they arrive under the row lock. The control shows the pending choice as selected-but-waiting, never as in force.
- **Rationale**: "the last choice wins" without blocking the control.
- **Alternatives considered**: disabling the control while a request is in flight (a slow answer would make a double tap feel broken).

## D20. The engine contract, versioning and order

- **Decision**: the engine's input is described only as inputs and outputs ([contracts/engineAggressivenessInput.md](./contracts/engineAggressivenessInput.md)). The next engine version is a minor one (provisionally `1.1.0`: a new optional input, nothing removed). The type is a string union defined in both repositories with the same three values; it matches structurally, so this repository needs no import from the engine for it.
- **Rationale**: the engine is private and this repository public (CLAUDE.md), so the contract names no rule. A minor bump is the honest size of an additive, default-preserving change.
- **Alternatives considered**: this repository importing the type from the engine (couples the league's type to a release that is not out yet, and the work before the release would not compile); putting the type in `@endzone/shared` (the engine syncs a vendored copy of shared, so the type would need a sync there too).

## D21. The live clock follows the level (FR-034)

- **Decision**: `runningClockSeconds(level, seconds, timeRemaining)` in `teamAggressiveness/runningClockSeconds.ts` moves the seconds of a play after which the clock keeps running by -5 for agressivo, +5 for conservador and 0 for equilibrado. It is applied in `callTimeoutAfterPlay` (`workerTimeouts.ts`), the one place that decides whether the clock keeps running, to the play's `timeElapsed` and its shared outcome's. A play never drops below 13 seconds (the engine counts 12 or fewer as a stopped clock), and added seconds never pass the time left in the period. A play that a timeout, an incompletion, a kick, a score or a turnover stopped is not touched, and nothing changes with `aggressivenessOff`. The level is the one at the snap, read before the play moves the score.
- **Measured**: from a fixed 4th-quarter spot with 10:00 left (1st and 10 at the 40, 1500 seeded snaps), a conservador leader by 10 used about 42.4 seconds per running-clock play, a tied team 37.4 and an agressivo trailer by 10 about 31.0. Without the change all three sat near 37.4.
- **Rationale**: the owner decided on 2026-12-06 that a level should also change the pace. Five seconds either way is near the gap between a hurry-up and a clock-killing drive in the NFL and keeps the per-game play count inside the realism bands.
- **Alternatives considered**: changing the engine's time per play (private repository, a new release for a league-side rule); a multiplier (an unbounded product on long plays).

## Open points for the owner

- **D3 and D5 numbers** are the plan's choice; they are provisional until the calibration task reads the 32 real rosters.
- **D12**: the coach's own change is not announced by the notice. Say if it should be.
- **D11**: the seeded snapshots of the default mode are new files, not the old ones changed.
- The engine's version number and its band thresholds are decided in the engine's own spec.
