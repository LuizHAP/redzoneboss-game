# Research: Changing the Live Game's Speed Never Stops the Game

Read on 2026-11-28 in the worktree at `618af388` (main `b16d9fb6` plus the spec). Paths are under
`packages/website/game/` unless they say otherwise.

## R1. How the pause is reproduced and proven

**Decision**: An engine test per user story, on `useGameEngine` through `renderHook`, with fake
timers and a fake server (`__tests__/mocks/snapCheckingServer/snapCheckingServer.ts`) that installs implementations on
the existing action mocks (`kickoff`, `playSnap`, `readLiveState` in `__tests__/mocks/gameActions.ts`)
and checks the snap number with the server's own rule: the current number plays and moves the game
on, the previous one gets its saved answer again, any other gets
`{ ok: false, error: 'stale_snap', currentSnap }`. The fake records every request (action, snap,
time) and every refusal, can hold an answer to keep a play in flight, can move the game on as
another window would, and plays a script (routine plays, a highlight, a score, a kick, a 4th down
of the user's team, a failure). The suites assert what the coach sees (plays shown and when, the
pause, the prompt, the banner) and what the server receives (each snap number once, in order, no
refusal). Each suite runs with and without React's `StrictMode` wrapper, which stands in for
`next dev` (Finding 10). The browser check comes after the unit work, in the Orca browser against
the running dev server (quickstart §3).

**Rationale**: The issue's own reproduction was an engine test of this kind but it is not in the
repository, and it did not cover the ceremony, the pauses, the 4th down or the prefetch. The real
rule lives in `runLiveChange` (`packages/league/src/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`):
`snap === current` plays, `snap === current - 1` replays, anything else throws
`StaleSnapError(current)`. A fake with that rule fails the test the moment the browser asks twice
or out of order (FR-003, SC-004), which a plain `vi.fn` that answers anything cannot. Fake timers
make the delays (500 ms, 4000 ms, the replay) exact and the suites fast; the existing
`useGameEngineReplayPause.test.ts` already drives the engine this way.

**Alternatives considered**:

- Playwright end to end against the dev server: needs a whole game and the real timers (minutes per
  scenario), and cannot provoke a failed read; it is kept for the manual browser check only.
- Testing `executePlayAsync` alone with its harness: it misses the scheduler, where Findings 1, 7
  and 11 live. Used only for the refused-snap re-read (R6), next to the existing stale tests.

## R2. The first wait after a speed change (Finding 1, FR-002)

**Decision**: `setSimulationSpeed` writes the new speed into `stateRef.current` before it clears
the timer and calls `scheduleNextPlay`, as `resumeGame` and `simulateInstantly` already write
`stateRef` ahead of the render.

**Rationale**: `scheduleNextPlay` reads the speed from `stateRef.current`, which takes the new
state only on the next render. The `setState` updater runs later, so the wait is computed from the
old speed: fast to detailed snaps after 500 ms plus the replay, detailed to fast after 4000 ms plus
the replay. Writing the ref first is a one-line fix in the pattern the file already uses.

**Alternatives considered**:

- Passing the speed into `scheduleNextPlay` as a parameter: changes the scheduler's signature for
  every caller and leaves `stateRef` wrong until the render for anything else that reads it.
- Rescheduling from a `useEffect` on `state.speed`: runs after the render and the commit, twice
  under strict mode in development, and adds a second place that drives the timer.

## R3. What a speed change does to a wait already running

**Decision** (revised after review): The wait keeps its start. A speed change re-arms the one timer
for the new speed's delay plus the last play's replay, counted from when that wait began; when that
much time has already passed, the next snap goes at once. A play in flight or a snap asked for ahead
is left alone: the snap the change triggers finds the play still in flight (the `snap` guard
returns `null`, and the play's own end schedules the next wait at the new speed). The engine keeps
the wait's start and the highlights it covers in a ref (`waitRef`).

**Rationale**: FR-002 says the next snap waits the new speed's delay; counting it from the wait's
start keeps that true and keeps one timer. Restarting the wait from each change, the first choice
here, let a coach who switches more often than the fast wait (1.7 s for a routine play) hold the
game forever, which FR-001 forbids ("at any moment MUST NOT stop the next plays"). The `snap` guard (`playRunningRef`) and the prefetch's number check
(`prefetched.snap === snapRef.current`) already keep one request per snap; the fake server proves it
(FR-003).

**Alternatives considered**: Restarting the wait from the change (the first decision): simplest,
but repeated changes hold the game, as above. Keeping the old timer and ignoring the change until
the next play: breaks FR-002.

## R4. A speed change before the plays start (Finding 7, FR-006, User Story 3)

**Decision**: `scheduleNextPlay` returns without a timer unless the game has started
(`isPlaying && ceremonyPhase === 'none'`), besides its current checks (paused, awaiting a decision,
over). `proceedToGamePlay` writes `ceremonyPhase: 'none'`, `isPlaying: true`, `isPaused: false`
into `stateRef.current` before it calls `scheduleNextPlay`, since it schedules in the same tick as
its `setState`. The speed the coach picked during the toss is already in the state, so the first
play waits that speed's delay plus the opening kickoff's replay.

**Rationale**: `initializeGame` leaves `isPaused: false`, and `useCoinTossCeremony` draws the toss
at once, so `gameState` exists from the first render. A speed change during the toss starts the
loop; `executePlayAsync` then finds a game that is neither paused nor waiting and asks the server for
a play with snap 0 before the opening kickoff. The server accepts it (it kicks off on its own for the
first play), the prefetch asks for snap 1, and the ceremony's kickoff then goes with a number a play
already used. The scheduler is where the "only in a started game" rule belongs: it covers every
caller, not only the speed button.

**Alternatives considered**:

- Disabling the speed button during the ceremony: the owner's answer (Clarifications Q2) keeps it
  usable.
- Guarding only `setSimulationSpeed`: leaves the scheduler able to start a loop from any other
  caller in the ceremony.
- Checking `ceremonyPhase` in `executePlayAsync`: the loop would still poll every 500 ms during the
  toss.

## R5. PLAY while a 4th-down decision waits (Finding 11, FR-005, US2 scenario 4)

**Decision**: `resumeGame` returns without a change while a 4th-down decision waits
(`stateRef.current.isAwaitingDecision && stateRef.current.tacticalPrompt !== null`). The game stays
paused, PLAY keeps reading PLAY (`running = isPlaying && !isPaused`), the decision stays on screen
(the pause screen, or `tacticalDecisionToasts.tsx` once the screen is closed), and the decision
itself (`submitDecision`), or turning on "coach decides" (`toggleAiDecisionMaker`), stays the way on.

**Rationale**: Today `resumeGame` clears the prompt and schedules the snap; the button reads PAUSE
for the delay plus the replay (6 s and more at detailed), then `executePlayAsync` meets the same
4th down, asks again and pauses: continue looks like it did nothing. Every path that reaches
`resumeGame` (PLAY, Space, Escape on the open pause screen, the pause screen's resume, Try again)
then behaves the same, and the pause screen's close already leaves a waiting decision alone
(`pauseModal.tsx` `handleClose`).

**Alternatives considered**:

- PLAY opens the pause screen on the decision: a new behaviour of the button, not asked by the spec
  (US2 scenario 4 only asks that the decision stay on screen and the button not read PAUSE); it can
  be proposed to the owner later.
- Disabling PLAY during a decision: a visible change of the control; the spec has no screen change.
- Letting PLAY hand the 4th down to the computer: decides for the coach without asking.

## R6. Try again after "Reload the page to continue" (Finding 4, FR-007, US2 scenario 6)

**Decision**: The stale-snap branch of `executePlayAsync.ts` moves into a new
`lib/gamePlay/catchUpLiveGame.ts`, which reads the game where the server has it (`readLiveGame`)
and applies it. On a refused snap it behaves as today: brought up to date and paused, PLAY resumes
(Clarifications Q3, no new message). When that read fails, it shows today's banner and sets a new
engine ref, `resyncRef`, to `true`, and writes the pause into `stateRef` at once so the loop does
not schedule past it. The next continue (Try again, which calls `resumeGame`, or any other way the
game resumes) reaches `scheduleNextPlay`, which sees the ref and reads the game before the wait
(revised after review: reading at the start of the next run made Try again wait twice, 9.2 s at
detailed). On success the read applies the server's game, takes its `nextSnap`, drops a snap asked
for ahead and clears the ref; the game keeps the pause state it has then, so a coach who paused
during the read stays paused; otherwise the one wait follows. On failure the banner shows again and
nothing is sent. No snap number the server refused is ever sent again.

**Rationale**: Today Try again resends the refused number, the server refuses it again, and the
game only goes on if the second read works, paused once more. Reading first keeps the browser's
play log, score and stats equal to the server's (constitution IV). Going on unpaused after the
re-read avoids a second "continue" for one click.

**Alternatives considered**:

- Sending the refusal's `currentSnap` on Try again (the spec allows it): the server would play from
  its own situation while the browser's log and box score miss the plays it never saw.
- Reloading the page on its own: a new behaviour the spec does not ask for, and it drops the
  session's local play log.
- Re-reading but staying paused: needs a second PLAY after Try again, the very "continue does
  nothing" the issue reports.
- Keeping the branch inside `executePlayAsync.ts`: grows a file already past the service limit.

## R7. A play in flight and the snap asked for ahead (Finding 12, FR-003)

**Decision**: No change. The tests change the speed while a play's answer is held by the fake
server and while the prefetched answer is out, and assert that every snap number is asked once and
in order, that no request is refused and that the answer asked ahead is shown, not asked again.

**Rationale**: `snap` runs one play at a time and returns `null` to a second call; the prefetch is
used only when its number is the current one and its call is the computer's. RED-85's contract
(`specs/085-game-request-performance/contracts/prefetch.md`) already says a speed change applies
from the next replay and does not drop a held answer.

**Alternatives considered**: Dropping the prefetch on a speed change: the server has already played
that snap, so asking again would only get the replayed answer; nothing gained.

## R8. The field's drawing and the wait after a resume (Findings 2 and 3, FR-010)

**Decision**: No change. The browser check records whether the field looks frozen after a change
mid-play (Finding 2) and how long a resume at detailed waits (Finding 3); a guard test asserts the
resume's wait is the speed's delay plus the replay (SC-003). If the browser check shows either is
the pause the owner saw, the spec is amended before any change (FR-010).

**Rationale**: Both are timing by design: the field runs a detailed play from the line-up for
4200 ms, and a resume waits the speed's delay plus the last replay. Neither stops the game or the
snaps. Changing them is a change of pace the spec keeps out of scope.

**Alternatives considered**: Skipping the replay part of the wait on a resume (the replay was shown
before the pause): a pace change, so a question for the owner, not part of this fix (see the plan
report).

## R9. React's strict mode (Finding 10)

**Decision**: No change. Every engine suite of this feature runs once plain and once wrapped in
`StrictMode`; the decision suite already does (`useGameEngineFourthDown.test.ts`).

**Rationale**: `submitDecision` and `toggleAiDecisionMaker` schedule inside updaters; under strict
mode the updater runs twice and both copies schedule through the same timer, so the second replaces
the first. The suites prove it; the production build check covers the rest (R11).

**Alternatives considered**: Moving the scheduling out of the updaters: a refactor of paths that are
not shown to fail.

## R10. Keyboard, FAST SIM and the spectator (Findings 8 and 9, edge cases)

**Decision**: No change; checked in the browser. Space's default is prevented by
`gameKeyDownHandler.ts`, so a focused speed button is not also clicked; Enter on it changes the speed
and the game keeps playing (R2). FAST SIM's question covers the speed button and Keep playing
resumes only a game it paused. A spectator's game runs the same engine through `requestSnap` and
`readLiveGame`, which pick `watchSnap` and `readWatchState` for a watched game, so every fix applies
to it.

**Rationale**: None of these paths sets a timer or a pause other than through the engine actions
the fixes change.

**Alternatives considered**: Unit tests for the keyboard on a focused button: jsdom does not run a
button's default activation on Space the way a browser does, so the browser is the meaningful
check.

## R11. The production build (FR-008, SC-001)

**Decision**: The browser check runs first against the running dev server (strict mode on). The
production build check (`next build` and `next start` from the worktree on a free port, strict mode
off) needs a second server and is marked for the owner's go-ahead in quickstart §4; the
`StrictMode` and plain runs of the engine suites cover the difference between the two meanwhile.

**Rationale**: The project rules forbid an agent starting the dev server and say nothing of a
production server; building and serving a second copy also loads the machine. The owner decides.

**Alternatives considered**: Checking on redzoneboss.com: only possible after the deploy, so it
cannot gate the merge; the owner may play a game there afterwards.

## R12. Where the refused-snap code lives

**Decision**: `lib/gamePlay/catchUpLiveGame.ts` exports one function that reads the live game
and returns the state to apply, used by `executePlayAsync.ts` in two places (the refusal, and the
re-read before the next snap). Types stay with their owners (`SavedLiveGame` in `readLiveGame.ts`,
`GameEngineState` in `engineState.ts`).

**Rationale**: One responsibility per file (constitution III), and `executePlayAsync.ts` does not
grow.

**Alternatives considered**: A method on the hook: the hook is already far past its limit.
