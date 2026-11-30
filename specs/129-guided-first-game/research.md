# Research: Guided First Game

Read on `81a11366` (`origin/main` with RED-130 merged) plus the spec commit `0fe79b40`. Paths:
`W/` is `packages/website/`, `G/` is `packages/website/game/`. Design source: the "Redzone Boss
Admin" canvas, page "Carreira", boards "Partida guiada · 1 O snap" to "4 A velocidade"
(`GuidedGame.dc.html`, desktop 1280 and phone 390), "Ajuda · Rever" (`HelpRewatch`,
`HelpRewatchDone`, `HelpRewatchPhone`) and "Menu da conta · Help" (`AccountMenuHelpPhone`).

## R1. Holding the first snap until the trail closes

**Decision**: `proceedToGamePlay` gains an optional `{ held: true }`. With it, the engine does what
it does today (ceremony `none`, `isPlaying: true`, phase `normal_play`, clock running) but sets
`isPaused: true` in `stateRef` and in `setState`, and does not call `scheduleNextPlay()`.
`useCoinTossCeremony` receives `holdFirstSnap` and calls `proceedToGamePlay({ held: true })` while
the trail is pending. When the trail closes (Jogar, Pular, ESC), `useGuidedFirstGame` calls the
existing `resumeGame()`, which clears `isPaused` and schedules the first snap.

**Rationale**: `proceedToGamePlay` writes `stateRef` and schedules the first snap in the same call,
before React renders (`useGameEngine.ts` 635-672), so any gate that waits for a render is too late.
Starting the game paused puts the screen in the state the trail needs: the scoreboard shows the
down and distance (`broadcastMain.tsx` passes `down` only when `inPlay`, which is false during the
ceremony), PLAY/PAUSE is enabled and reads PLAY (the board shows PLAY), FAST SIM and the speed
button are on screen. `resumeGame` already exists, sends no event, and is the path a player's own
PLAY takes after a pause. `pauseGame` is not used because it sends `live_paused`, which the trail
must not fake.

**Alternatives considered**:

- Not calling `proceedToGamePlay` until the trail closes (hold in `kickoff_result`): the screen
  stays in the ceremony, so `down-chip` is missing (step 3 would fall back to the centre), PLAY is
  disabled and FAST SIM is hidden.
- Calling `proceedToGamePlay()` then `pauseGame()`: the first snap's timer is already set (500 ms
  at FAST, 0 ms in instant), the pause would race it, and it sends a `live_paused` the player never
  asked for.
- A new `guideHold` flag read by `scheduleNextPlay`'s guard: one more engine state to keep in step
  with `isPaused`, when `isPaused` already means "no snap until resumed".

## R2. A game reopened in the middle, a finished game, a watched game

**Decision**: the trail opens when it is pending and the game is in play:
`ceremonyPhase === 'none' && isPlaying && gameState?.phase !== 'game_over' && !openedFinished`.
`useGuidedFirstGame` also receives `startsWithCeremony = initialization.liveGame === null`. On
close it calls `resumeGame()` only when `startsWithCeremony` is true. A watched game passes no
`guidedGame` prop, so the trail is never pending there.

**Rationale**: `reopenedGameState` already opens a game in the middle with `ceremonyPhase: 'none'`,
`isPlaying: true`, `isPaused: true` (`G/lib/gamePlay/reopenedGame.ts`), so the trail opens at once
and FR-003 is kept by not resuming it. A finished game opens with `openedFinished: true` and phase
`game_over`. The watch page (`app/play/watch/[gameId]/page.tsx`) renders `LiveGameBroadcast` with
`spectator` and its own `WatchGamePage`, which will omit `guidedGame`. An instant simulation from
the Central never opens `/play/game/<id>`.

**Alternatives considered**: tracking in a ref whether the ceremony ran on this page. It gives the
same answer as `initialization.liveGame === null` with more code and a StrictMode double-mount to
think about.

## R3. Keyboard: Space, F, digits and ESC while the trail is open

**Decision**: `GameKeyDownParams` gains `guideOpen: boolean`. `createGameKeyDownHandler` returns
at once when it is true, before the ESC branch and before any `preventDefault`. The trail has its
own `window` keydown listener (`useGuidedGameKeys`): ESC acts as Pular, Tab and Shift+Tab stay
inside the card. Enter and Space on a focused card button keep their native click.

**Rationale**: the game's listener calls `preventDefault()` on Space (`gameKeyDownHandler.ts` 65-74),
which would block the native activation of the focused "Próximo". Returning before it leaves the
browser's default alone. Both listeners sit on `window`; the game's reads its parameters through a
ref updated after each render (`useGameKeyboardShortcuts.ts`), so on the ESC that closes the trail
the game's handler still sees `guideOpen: true` and does nothing, and the pause modal does not open
on the same key press. Arrow keys are not bound (the spec names no shortcut but ESC).

**Alternatives considered**: a capture-phase listener with `stopImmediatePropagation()`; it works
but hides the rule in event order instead of stating it in the handler that owns the keys. Keeping
the old overlay's arrow-key navigation: not asked for, and a stray arrow would move the trail.

## R4. Reuse or replace `TutorialOverlay`, `TutorialTooltip`, `WelcomeModal`

**Decision**: replace. A new `GuidedGameOverlay` (dim layer, outline, card placement), a
`GuidedGameCard` (the step's place, dots, title, text, Pular, Voltar, Próximo or Jogar), a pure
`cardPlacement.ts`, and two hooks: `useGuidedTarget` (find, scroll into view, measure) and
`useGuidedGameKeys` (ESC, focus trap, focus return). `TutorialOverlay`, `TutorialTooltip`,
`WelcomeModal`, `HelpMenu`, their tests, `tutorialContent.ts`, the `data-tutorial-target`
attributes, the `tutorial-*` CSS in `W/app/globals.css`, `OnboardingProvider` and the Profile
screen's "Replay Tutorial" are removed (FR-016 to FR-018).

**Rationale**: `TutorialOverlay` (535 lines) is typed on `TutorialStep` and `TUTORIAL_CONFIG` from
`tutorialContent.ts` (545 lines of English topics for other screens), has English buttons (Back,
Skip, Next, Finish, an X), a single `querySelector` target, no scroll into view, and its own ESC
and arrow listeners. Reaching the style guide's 200-line limit means splitting it into the same
four or five files a new overlay needs. What is kept is its behaviour: the dim layer with a cut-out,
the outline, the focus trap and focus return, the centred card when the target is missing, and the
screen reader's step announcement. `TutorialTooltip` repeats the positioning and `WelcomeModal`
adds a screen before the trail with a browser-side "don't show again" (spec Clarifications).

**Alternatives considered**: refactoring `TutorialOverlay` in place and keeping its name. Every
line changes (Portuguese copy, steps type, placement, scrolling, keys), so the history would show a
rewrite under an old name, and its three English tests would be rewritten too.

## R5. The dim layer and the outline

**Decision**: one fixed `div` at the target's rectangle (plus 6 px padding, 8 px radius) draws the
outline and the dim at once:
`box-shadow: 0 0 0 3px #dc2626, 0 0 0 7px rgba(220,38,38,0.28), 0 0 0 9999px <dim>` with
`pointer-events: none`. A transparent, full-screen layer under the card catches every pointer
event, so nothing under the trail can be tapped. The dim is `rgba(0,0,0,0.55)` in the light theme
and `0.68` in the dark one, as on the boards. With no target, the dim is a plain full-screen layer.

**Rationale**: the boards raise the real element above the dim (`z-index: 3`). On the real screen
the scoreboard is `overflow-hidden` and sits in other stacking contexts, so raising one element
would clip it or need style changes on three components. A spread shadow gives the same picture
with one element, follows the measured rectangle, and needs no change to the lit components.

**Alternatives considered**: the old SVG mask with a cut-out rectangle and a separate outline
(two layers to keep in step); `z-index` on the target (above).

## R6. Finding the lit elements

**Decision**: a `data-guided-game-target` attribute on the elements, values `snap` (the PLAY/PAUSE
button in `broadcastControls.tsx`), `play_call` (the caption's team chip and its text in
`playCaption.tsx`, and the empty placeholder `<p>` when there is no caption yet), `fourth_down`
(`down-chip` in `scoreboardClock.tsx`) and `speed` (the speed button in `broadcastControls.tsx`).
`useGuidedTarget` takes the union of the rectangles of every element with the step's value. No
match, or only zero-size matches, means "missing" and the card is centred (FR-007).

**Rationale**: the board draws the caption step's outline around the chip and the text together
(`capBox`), and `PlayCaption` returns them as two siblings in a fragment inside a wrapping flex row;
the union matches the board without wrapping them in a new element that would change the row's
wrap. `data-testid` values are the tests' contract and stay theirs.

**Alternatives considered**: refs threaded from `LiveGameBroadcast` through `BroadcastMain`,
`BroadcastFieldCard`, `BroadcastControls` and `BroadcastScoreboard` (four prop layers for four
elements); a wrapper `span` around the caption (changes the flex wrap at 360 px).

## R7. Scrolling into view and placing the card on a phone

**Decision**: on each step, `useGuidedTarget` calls
`element.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })` on the first
match, then measures on `scroll` (capture, passive), `resize` and one `requestAnimationFrame`.
`cardPlacement.ts` (pure) gets the target rectangle, the card's measured size and the viewport,
and returns `{ top, left, arrowLeft, side }`: card width `viewport - 24` below 640 px and 360 from
640 up; below the target with a 14 px gap when it fits, above when it does not, and in every case
`top` clamped inside the viewport with a 12 px margin; horizontally centred on the target and clamped; the arrow points at the target's
centre, clamped 16 px inside the card; no target gives the centre and no arrow.

**Rationale**: FR-007 and FR-008. At 360 × 640 the card is about 210 px tall (title, three or four
lines of text, a 44 px button row) and the lit element sits in the middle after the scroll, so the
card always fits on one side. The function is pure, so the phone sizes (360 × 640, 390 × 844,
430 × 932) are unit tested; the browser check confirms the real heights.

**Alternatives considered**: a fixed bottom sheet on phones (the boards place the card next to the
element with an arrow on the phone too); Radix `Popover` (built for an anchor the user clicked,
with its own focus and dismiss rules that fight the trail's).

## R8. Where the account's trail state lives

**Decision**: a column on `users`: `guided_game text NOT NULL DEFAULT 'due'`, with
`CHECK (guided_game IN ('due', 'replay', 'done'))` through `enumCheck`. The migration adds the
column (every existing row gets `'due'` from the default) and then sets every existing row to
`'done'` in the same file (FR-012). New accounts, created by the `on_auth_user_created` trigger,
start `'due'` from the default.

**Rationale**: `users` has a row for every account from sign-up on, and already keeps one-time
marks (`signup_counted_at`, `show_in_ranking`). The same pattern, a generated migration with a
hand-written `UPDATE` after a `statement-breakpoint`, is on `main` in
`20261025142524_signup_counted_at.sql`. One column with three values states the three states the
spec names (Key Entities) without impossible combinations.

**Alternatives considered**:

- `user_settings`: a row exists only after the player saves settings (`updateSettings.ts`
  upserts), so the migration would insert a row for every account, every read would need a left
  join with a default, and every write an upsert. Its `has_completed_tutorial`,
  `tutorial_progress` and `last_tutorial_step` belong to the old tutorial being retired (FR-018).
- Two columns (`guided_game_done_at` timestamp and a `replay` boolean): four combinations for
  three states.
- Browser storage: FR-001 forbids it.

## R9. Reading the state for the live game page

**Decision**: `readGuidedGame(userId)` (`G/server/data/guidedGame/readGuidedGame.ts`), one
`select guided_game from users where id = $1`, runs in `getGamePage`'s existing `Promise.all`
beside the teams and the week's games. `GamePage` gains `guidedGame: GuidedGameState`;
`WatchGamePage` omits it. `LiveGameScreen` passes it to `LiveGameBroadcast`.

**Rationale**: only the live game page needs it, and `verifyPlayer` runs on every request and is
built by many test fixtures (`VerifiedPlayer`), so a field there costs every screen for one. The
read is parallel to the queries already there, so it adds no round trip to the page.

**Alternatives considered**: a column in `verifyPlayer`'s select (above); a separate client fetch
after mount (a flash of the game running before the trail, and the state would reach the browser
later than the kickoff on a fast connection).

## R10. Writing the state: two Server Actions, and page refreshes

**Decision**: `finishGuidedGame()` sets `guided_game = 'done'` for the signed-in account.
`replayGuidedGame()` sets it to `'replay'` only where it is `'done'`; an account that is still
`'due'` stays due, so its next showing is counted as a first view. Both use `playerAction` with
`z.undefined()`, `refreshes: false` and no `allowDismissed`.

**Rationale**: `playerAction` calls `refresh()` after a change unless `refreshes: false`. The live
screen would survive it, since `LiveGameScreen` keeps its first props (`useState(props)`) for
exactly this reason, but the refresh would re-run `getGamePage` and the draft check mid-game for
nothing. The Help screen has no server-rendered state that depends on the trail. The dismissed
rule stays as `PlayerActionOptions` documents it ("the one action a dismissed coach may take"); a
dismissed coach cannot open a live game, and on Help the card shows the failure line.
`replayGuidedGame` keeping `'due'` is a refinement of FR-015: the player sees the same confirmation
and the same trail, and the dashboard's first-view charts (`replay: false`) stay true.

**Alternatives considered**: one action with an input `'done' | 'replay'` (two different rules
behind one name, and the input would need its own refusal tests); `allowDismissed: true` (widens a
rule that names one action on purpose).

## R11. Closing never waits for the save

**Decision**: `useGuidedFirstGame` closes the trail and resumes the game first, then calls
`void finishGuidedGame().catch(() => undefined)` and ignores an `ok: false` answer. Nothing is
shown on failure (FR-009, FR-010).

**Rationale**: the spec puts the game first; a failed save only means the trail may show again in a
later game, which FR-010 accepts.

**Known limit**: Next runs a page's Server Actions one at a time. The first snap after Jogar is
itself a Server Action (`playSnap`), so a slow `finishGuidedGame` can delay it by the save's
round trip. The game never waits on the save's answer in code, and one short `update` is a small
delay; accepted for now.

## R12. Sending the three events

**Decision**: a small module `G/lib/guidedGame/guidedGameEvents.ts` with `sendGuidedGameShown`,
`sendGuidedGameStepCompleted` and `sendGuidedGameSkipped`, all through `trackEvent`, with
`tutorial: 'first_game'` and `replay` from the state the page read. `useGuidedFirstGame` keeps
`shownRef` (one `tutorial_shown` per showing, safe under StrictMode's double effect) and a
`completedRef` set of step numbers (a step done again after Voltar sends nothing). Pular and ESC
send `tutorial_skipped` with the step on screen. Voltar sends nothing. The events stay browser
events (spec Clarifications; constitution VI deviation in plan.md's Complexity Tracking).

**Rationale**: the step clicks happen only in the browser. The outcome (finished or skipped) is
recorded on the server as the account's state. One module holds the event names, which
`tutorialEvents.test.ts` checks as the only sender.

## R13. The dashboard charts

**Decision**: three charts on `RETENTION_FUNNEL_DASHBOARD`, no builder change:

1. `guided_game_steps`, "Primeira partida guiada: até onde vão": funnel of `tutorial_shown`, then
   `tutorial_step_completed` with `step` `snap`, `play_call`, `fourth_down`, `speed`, every step
   filtered on `tutorial: 'first_game'` and `replay: false`, window 1 day.
2. `guided_game_skips`, "Onde pulam a trilha": trend of `tutorial_skipped` with the same two
   filters, broken down by `step`, `ActionsBarValue`.
3. `guided_game_to_finish`, "Da trilha ao jogo terminado": funnel of `tutorial_shown` (same
   filters), then `game_finished`, window 1 day.

**Rationale**: FR-023 names `step_number` 1 to 4, but `ChartPropertyValue` is
`string | boolean | { regex }`; the step's id is a string with a one-to-one map to its number
(contracts/events.md), so the filter is the same set of events with no change to
`chartQueries.ts`. `existingDashboards.test.ts` snapshots only the acquisition, engagement and
retention dashboards, so the funnel dashboard may change. The engagement dashboard's feature chart
breaks `feature_used` down by `feature` (`engagementDashboard.ts` 139-140), so the two new features
appear there with no query change and the snapshot holds. `catalogCoverage.test.ts` fails if an
event is charted and still carries `offDashboard`, so the reasons go in the same change.

**Alternatives considered**: widening `ChartPropertyValue` to numbers (a builder change and a
`chartFilters` test for one chart, for the same result).

## R14. The Portuguese copy

**Decision** (full list in `contracts/copy.md`):

- The four steps take the boards' text, since FR-005 says its draft is final on the boards.
- The Help card keeps the spec's FR-014 text and FR-015's two lines, not the board's
  ("Reveja o passo a passo da primeira partida: …" and "A trilha volta na sua próxima partida."):
  the board's "próxima partida" also reads as a game simulated from the Central, which shows no
  trail, and "trilha" is the spec's internal word. The card's layout, red left border and the
  disabled Rever after success follow the board.
- The menu item is "Help", in English like its neighbours (spec Clarifications).

**Rationale**: the boards are the designer's proposal and the plan may refine them; each change is
listed for the owner in plan.md's prototype deviations.

## R15. Screen tests on the real live game

**Decision**: the US1 to US3 screen tests render `LiveGameScreen` with the real `GamePlayProvider`
and engine, under fake timers, with the server actions mocked as the engine tests do
(`vi.mock('@game/server/actions/games/kickoff', () => import('@game/__tests__/mocks/gameActions'))`,
the same for `playSnap`, answered by `snapCheckingServer`), `next/navigation` mocked,
`finishGuidedGame` mocked, `@/lib/analytics/trackEvent` mocked and
`Element.prototype.scrollIntoView` stubbed (jsdom has none). A shared helper
`G/__tests__/mocks/guidedGameScreen/renderGuidedLiveGame.tsx` renders it and advances the coin toss
(`coinTossMs`) and kickoff. "No snap under the trail" is `server.requests` holding only the kickoff.

**Rationale**: the spec asks for screen tests (FR-024), and the risk is in the wiring between the
ceremony, the engine and the overlay, which slice-mocked tests (`liveGameBroadcast.test.tsx`) do not
exercise. `matchMedia`, `ResizeObserver` and `IntersectionObserver` are already mocked in
`G/__tests__/setup.tsx`.

**Fallback** (if the full broadcast does not render in jsdom within the 300-line test limit): the
overlay flow on `LiveGameBroadcast` with the slice mocks of `liveGameBroadcast.test.tsx`, plus the
held start proven on the engine harness (`useGameEngineHeldStart.test.ts`). The tasks keep both
layers, so dropping the full render loses no requirement.

## R16. Accessibility and motion

**Decision**: the card is `role="dialog"`, `aria-modal="true"`, labelled by its title and described
by its text; "1 de 4" is part of the dialog; focus goes to the primary button on open and returns
to the element focused before when it closes; buttons are at least 44 px tall. With
`prefers-reduced-motion` (`usePrefersReducedMotion`), the outline moves with no transition and the
scroll is instant; otherwise `motion-safe:transition` on the outline's position and size.

## R17. The account menu item and the Help card

**Decision**: "Help" with lucide's `CircleHelp` icon, between Profile and What's new, as on the
board, a `Link` to `gamePaths.help` sending `feature_used` `header.help_link`. The card
`GuidedGameReplayCard` (`G/components/help/guidedGameReplayCard/`) sits above `QuickStartGuide` in
`HelpScreen`; Rever sends `feature_used` `help.guided_game_replay`, then calls
`replayGuidedGame()`; success shows the confirmation in a `role="status"` line and disables Rever
for the rest of the visit; failure shows the error line and keeps Rever enabled.

## R18. Two tabs, a hidden tab, career changes

Nothing extra. Each tab shows its own trail; the first close stores done; the second close writes
done again. A hidden tab holds the game paused under the trail. The state belongs to the account,
not the career, so restarting a career or a dismissal changes nothing.
