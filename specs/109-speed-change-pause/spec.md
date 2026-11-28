# Feature Specification: Changing the Live Game's Speed Never Stops the Game

**Linear**: RED-109 (https://linear.app/redzonegame/issue/RED-109/jogo-ao-vivo-trocar-de-fast-para-detailed-pausa-o-jogo)

**Feature Branch**: `lpansarini/red-109-jogo-ao-vivo-trocar-de-fast-para-detailed`

**Created**: 2026-11-28

**Status**: Draft

**Input**: User description: "RED-109: Jogo ao vivo: trocar de fast para detailed pausa o jogo. Switching the live game's speed from fast to detailed mid-game pauses the game, and it does not go on after the coach clicks to continue. Changing the speed at any moment must keep the game going, and any pause must resume with the coach's continue action."

## Original Issue

**RED-109: Jogo ao vivo: trocar de fast para detailed pausa o jogo**

Project: Modo Carreira · Labels: Bug · Milestone: Fase 6 · Partida em campo · no comments.

The description is copied below as it stands in Linear, including the drafted spec in its collapsible section. That draft is the basis of this spec; where the code read on 2026-11-28 says otherwise, the section "Findings in the code" corrects it.

> ## Contexto
>
> Visto pelo dono jogando depois da [RED-21](https://linear.app/redzonegame/issue/RED-21/campo-2d-com-os-jogadores-na-partida): ao trocar a velocidade de fast para detailed no meio de uma partida, o jogo pausa e não continua depois de clicar em continuar. Uma reprodução no motor (`useGameEngine`, com um servidor de teste que confere o número do snap como o real) trocou a velocidade em cinco momentos depois de uma jogada e o jogo seguiu em todos, sem snap recusado; a causa está fora do laço de jogadas ou num caminho que o teste não cobriu (tela, pausa, prompt de 4th down, replay).
>
> ## Escopo
>
> - Reproduzir a pausa no navegador e achar a causa.
> - Trocar a velocidade a qualquer momento não pausa o jogo; se ele pausar por outro motivo, continuar retoma.
>
> ## Pronto quando
>
> - Trocar de fast para detailed, e de volta, no meio de uma partida, mantém o jogo andando, com teste que reproduz a pausa.
>
> ## Perguntas em aberto
>
> 1. What did the owner see when the game paused (the button turning to PLAY, the red "next play could not be run" banner, the pause screen, a 4th-down decision), which "continue" did he click (PLAY, Try again, closing the pause screen, Keep playing), and was it on [redzoneboss.com](http://redzoneboss.com) or the local game? — Proposed default: reproduce in the local game and on a production build, at both speeds and across the moments in User Story 1, and fix every path above that pauses or stalls the game.
> 2. Should the speed button stay usable during the coin toss and the kickoff result? — Proposed default: yes; it only sets the speed the game will start with.
> 3. Today only the button turns to PLAY. Should a short message say the game was brought up to date and is paused? — Proposed default: no new message; the PLAY button resumes it, and the "Reload the page" case stops resending the refused snap.
>
> **Spec (Spec Kit, 109-speed-change-pause)** _(a collapsible section in the issue)_
>
> ### Design source
>
> No screen change. The fix works on the live game screen as it is today (`/play/game/<id>`): the speed button under the field (FAST / DETAILED), the PLAY / PAUSE button, the pause screen, the "next play could not be run" banner and the field's Replay.
>
> ### What we know
>
> The engine's play loop was already checked (see the issue). These are the other paths, read in the code on 2026-11-25, that could pause or stall the game around a speed change. The first task is to reproduce the pause in the browser and say which one it is.
>
> 1.  **The first wait after the change uses the old speed.** The speed change restarts the wait for the next snap at once, before the new speed is saved where that wait reads it. Going from fast to detailed, the next snap comes after the fast wait (0.5 s plus the replay), not the detailed one (4 s plus the replay).
> 2.  **The field redraws the current play when the speed changes.** At detailed the play on the field starts from the line-up and runs 4.2 s; at fast it starts from the snap and runs the replay's length. A change mid-play restarts the drawing from the line-up, and the drawing jumps to its end frame when the replay's own length (1.2 s or 2 s) runs out. The field can look frozen on the line-up for a moment.
> 3.  **A resume at detailed waits 4 s before anything moves.** After the coach clicks PLAY, the next snap waits the full detailed delay, and the button already reads PAUSE. A second click in that wait pauses the game again, which looks like "continue does nothing".
> 4.  **The game pauses itself without a word when the server has moved on.** When the server refuses a snap number as old, the game reloads where the server has it and stays paused, with no banner; only the button turns to PLAY. If that reload fails, the banner says "Reload the page to continue", and its Try again sends the same refused snap again, so it never goes on.
> 5.  **A failed play pauses with a banner.** A server error or a 15 s timeout pauses the game; Try again resumes it.
> 6.  **A 4th-down decision pauses the game and opens the pause screen.** It resumes only with a decision; closing the screen without one leaves it paused.
> 7.  **The speed button works outside a running game.** It is enabled during the coin toss and the kickoff result, and while paused. During the kickoff result a speed change can start the play loop before the coach starts the game, and the start then runs a second loop.
> 8.  **The keyboard.** After a click the speed button keeps the focus. Space anywhere on the screen pauses or resumes the game; Escape pauses and opens the pause screen.
> 9.  **FAST SIM sits between PAUSE and the speed button.** A click on it pauses the game and asks to simulate the rest; Keep playing resumes it.
> 10. **Local development runs React's strict mode,** which runs some state updates twice. Two of the resume paths (a 4th-down decision, turning on "coach decides") schedule the next snap inside such an update.
>
> \[NEEDS CLARIFICATION: What did the owner see when the game paused (the button turning to PLAY, the red "next play could not be run" banner, the pause screen, a 4th-down decision), which "continue" did he click (PLAY, Try again, closing the pause screen, Keep playing), and was it on [redzoneboss.com](http://redzoneboss.com) or the local game? — Proposed default: reproduce in the local game and on a production build, at both speeds and across the moments in User Story 1, and fix every path above that pauses or stalls the game.\]
>
> ### User Scenarios & Testing
>
> #### User Story 1 - Change the speed mid-game and keep watching (Priority: P1)
>
> A coach watches his game at fast. On a drive he wants to see the plays, so he switches to detailed. The game goes on at the detailed pace. Later he switches back to fast and the plays come quicker. The game never stops on its own because of the switch.
>
> **Independent Test**: In a running game, switch from fast to detailed and back at each moment below: the next plays keep coming at the new speed, and no snap is refused by the server.
>
> **Acceptance Scenarios**:
>
> 1. **Given** a running game at fast, **When** the coach switches to detailed between two plays, while a play is on its way from the server, during a play's replay on the field, during his own Replay, or right after a score or a kick, **Then** the game keeps playing and the next snap waits the detailed delay.
> 2. **Given** a running game at detailed, **When** the coach switches to fast at the same moments, **Then** the game keeps playing and the next snap waits the fast delay.
> 3. **Given** a running game, **When** the coach switches the speed several times in a row, **Then** the game keeps playing at the last speed chosen, and each play is asked for once.
>
> #### User Story 2 - Continue always resumes a paused game (Priority: P1)
>
> When the game pauses, because the coach paused it, because a 4th down waits for his call, because a play failed or because the server had the game further along, the coach's way to continue resumes it, at the speed he last chose.
>
> **Independent Test**: Pause the game in each of these ways, change the speed while it is paused, then continue: the game resumes at the new speed.
>
> **Acceptance Scenarios**:
>
> 1. **Given** a game the coach paused, **When** he changes the speed and clicks PLAY, **Then** the game resumes at the new speed.
> 2. **Given** a game paused on a failed play, **When** the coach clicks Try again, **Then** the play is asked for again and the game goes on.
> 3. **Given** a 4th-down decision on screen, **When** the coach changes the speed and then decides, **Then** the game goes on with his call, at the new speed.
> 4. **Given** a game the browser reloaded from the server after a refused snap, **When** the coach clicks PLAY, **Then** the game goes on from where the server has it.
> 5. **Given** a paused game, **When** the coach changes the speed, **Then** the game stays paused until he continues.
>
> #### Edge Cases
>
> - A speed change before kickoff, during the coin toss or the kickoff result.
> - A speed change on the play that ends a quarter, the half or the game.
> - A speed change while FAST SIM asks to simulate the rest of the game.
> - A speed change while the coach's Replay holds the next snap.
> - A spectator watching another coach's game changes the speed.
>
> ### Requirements
>
> #### Functional Requirements
>
> - **FR-001**: Changing the speed of a running live game, at any moment, MUST NOT pause it or stop the next plays from coming.
> - **FR-002**: The next snap after a speed change MUST wait the new speed's delay (fast 0.5 s, detailed 4 s, each plus the last play's replay).
> - **FR-003**: A speed change MUST NOT make the browser ask the server for a play twice or out of order, so the server never refuses a snap because of it.
> - **FR-004**: Changing the speed of a paused game MUST keep it paused; the game resumes at the new speed when the coach continues.
> - **FR-005**: Every way the game pauses itself (a 4th-down decision, a failed play, a reload after a refused snap) MUST resume with the coach's continue action: a decision, Try again, or PLAY.
> - **FR-006**: A speed change before the game has started MUST NOT start the plays; they start when the coach starts the game. \[NEEDS CLARIFICATION: Should the speed button stay usable during the coin toss and the kickoff result? — Proposed default: yes; it only sets the speed the game will start with.\]
> - **FR-007**: When the game pauses itself after a refused snap, the coach MUST be able to tell it is paused and continue it. \[NEEDS CLARIFICATION: Today only the button turns to PLAY. Should a short message say the game was brought up to date and is paused? — Proposed default: no new message; the PLAY button resumes it, and the "Reload the page" case stops resending the refused snap.\]
> - **FR-008**: The fix MUST ship with a test that reproduces the pause found in the browser, shown to fail without the fix and pass with it, plus tests for the moments in User Story 1.
>
> ### Measurement
>
> No new event. This is a bug fix on a control that is already measured: `live_speed_changed` (with the speed chosen) and `live_paused` exist in the event catalog. `live_paused` counts only the coach's own pauses, so a pause the game makes on its own is not counted; the fix is checked by its tests and in the browser, not through analytics.
>
> ### Success Criteria
>
> #### Measurable Outcomes
>
> - **SC-001**: In the browser, switching from fast to detailed and back at each moment of User Story 1, in one game, never pauses it.
> - **SC-002**: The test that reproduces the owner's pause fails without the fix and passes with it.
> - **SC-003**: After any pause and a continue, the next play comes within the speed's delay plus the last play's replay.
> - **SC-004**: No snap is refused by the server in a game where the speed is changed at every moment of User Story 1.
>
> ### Assumptions
>
> - The pause comes from the browser side of the live game; the server's snap check and the engine's play loop already pass the issue's reproduction.
> - The speed button switches between fast and detailed only; the other speeds the game knows (instant, normal) are not offered to the coach and stay out of scope.
> - The delays (fast 0.5 s, detailed 4 s, plus the replay) and the field's drawing at each speed stay as they are, unless the reproduction shows one of them is the cause.
> - A spectator's speed button behaves like the coach's and gets the same fix.

## Clarifications

### Session 2026-11-28

The owner was away; the three open questions of the issue were decided unattended with the proposed default; owner to confirm.

- Q: What did the owner see when the game paused, which "continue" did he click, and was it on redzoneboss.com or the local game? → A: Unknown. The fix reproduces the pause in the local game and on a production build, at fast and at detailed, across every moment of User Story 1, and fixes every path in "Findings in the code" that pauses or stalls the game (FR-001 to FR-009). Decided unattended with the proposed default; owner to confirm.
- Q: Should the speed button stay usable during the coin toss and the kickoff result? → A: Yes. It only sets the speed the game will start with; it never starts the plays (FR-006). Decided unattended with the proposed default; owner to confirm.
- Q: Today only the button turns to PLAY after a refused snap. Should a short message say the game was brought up to date and is paused? → A: No new message. PLAY resumes the game, and the "Reload the page to continue" case stops sending the refused snap again (FR-007). Decided unattended with the proposed default; owner to confirm.

## Design source

None. No screen changes and no artboard is needed for this fix: no element is added, moved or reworded. It works on the live game screen as it is today (`/play/game/<id>`, `packages/website/game/components/liveGameUi/liveGameBroadcast.tsx`): the speed button under the field (FAST / DETAILED), the PLAY / PAUSE button, FAST SIM, the pause screen, the red "The next play could not be run" banner and the field's Replay.

## Findings in the code

Read on 2026-11-28 on `origin/main` (`b16d9fb6`). `useGameEngine.ts` last changed on 2026-11-21 (RED-21), before the issue was written, so the draft's reading mostly holds. Paths are under `packages/website/game/`.

1. **The first wait after a change uses the old speed. Confirmed.** `setSimulationSpeed` (`lib/gamePlay/useGameEngine.ts`) calls `setState` with the new speed, then calls `scheduleNextPlay` at once. `scheduleNextPlay` reads the speed from `stateRef.current`, which only takes the new speed on the next render. Going from fast to detailed, the next snap comes after the fast wait (500 ms plus the last play's replay, `replayPause` in `lib/gamePlay/replayLength.ts`), not after the detailed one (4000 ms plus the replay).
2. **The field takes the new speed for the play it is drawing. Confirmed in part.** `fieldVisualization.tsx` computes the play's run on every render from the speed (`sketchRunOf` in `lib/gamePlay/playSketch/sketchTiming.ts`): at detailed it starts from the line-up and lasts 4200 ms, at fast it starts from the snap and lasts the replay's length (1200 ms for a routine play, 2000 ms for a highlight, 2800 ms for a decisive kick). A change mid-play changes the run of the play on the field. Whether it looks frozen is for the reproduction to show.
3. **A resume at detailed waits 4 s before anything moves. Confirmed.** `resumeGame` schedules the next snap after the full delay plus the replay. `broadcastControls.tsx` shows PAUSE at once (`running = isPlaying && !isPaused`). A second click in that wait pauses the game again, which looks like "continue does nothing".
4. **A refused snap pauses the game without a word. Confirmed, with one correction.** When the server answers `stale_snap` (`liveChange.ts`, from `StaleSnapError` in `packages/league/src/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`), `executePlayAsync.ts` reads the game where the server has it (`readLiveGame`) and applies `reopenedGameState` (`lib/gamePlay/reopenedGame.ts`), which sets `isPaused: true`, clears the field's highlights and shows no message: only the button turns to PLAY. If that read fails, the banner says "This game moved on in another window. Reload the page to continue." Its Try again (`playErrorBanner.tsx`, wired to `resumeGame` in `broadcastMain.tsx`) sends the same refused snap number again, because nothing updated `snapRef`; the server refuses it again, and the game only goes on if the second read works, and then it is paused once more and needs another PLAY. The correction: it does not "never go on", but it always resends a number the server already refused, although the refusal carries the server's current snap (`currentSnap`), which the browser ignores.
5. **A failed play pauses with a banner. Confirmed.** A server error, or no answer within 15 s (`PLAY_TIMEOUT_MS` in `lib/gamePlay/requestSnap.ts`), sets `isPaused` and `playError`. Try again resumes and sends the same snap number (`useGameEngineSnap.test.ts` covers this).
6. **A 4th-down decision pauses the game and opens the pause screen. Confirmed.** `executePlayAsync.ts` sets the prompt and the pause; `useGameKeyboardShortcuts.ts` opens the pause screen for it. Closing the screen without a decision (`closePauseModal`) leaves the game paused.
7. **The speed button works outside a running game. Confirmed, but the draft's scenario is out of date.** The button has no `disabled` state (`broadcastControls.tsx`), so it works during the coin toss, the kickoff and while paused. The coach no longer starts the game: `useCoinTossCeremony.ts` draws the toss on its own, asks the server for the kickoff after 4 s (2 s with reduced motion) and starts the plays as soon as the kickoff result is in, so the kickoff result lasts one render. The draft's "the start then runs a second loop" no longer holds either: since RED-85, `snap` in `useGameEngine.ts` runs one play at a time and every wait shares one timer. What remains is worse: `scheduleNextPlay` checks neither `isPlaying` nor `ceremonyPhase`. A speed change during the coin toss starts the wait loop; before the toss result exists it keeps polling; once the toss result exists, the game is not paused, so the loop can ask the server for a play before the opening kickoff, with snap 0, which the server accepts as current. The kickoff that follows then goes with a number the play already used. The reproduction must confirm what the server and the screen do then.
8. **The keyboard. Confirmed.** `gameKeyDownHandler.ts`: Space pauses or resumes, Escape pauses and opens the pause screen (or closes it and resumes). Space's default is prevented, so a focused speed button does not also change the speed; Enter on it does.
9. **FAST SIM pauses the game to ask. Confirmed.** `fastSimButton.tsx` pauses a running game and asks; Keep playing resumes it only if FAST SIM paused it.
10. **React's strict mode in local development. Confirmed.** `next.config.ts` (Next 16) does not turn it off, so the App Router runs state updaters twice in development. Three resume paths schedule the next snap inside an updater: `submitDecision` (each branch, `auto` included) and `toggleAiDecisionMaker`. Both copies share one timer, so this likely does no harm, but the production build is the check (Clarifications, Q1).
11. **New: PLAY during a 4th-down decision pauses the game again.** The PLAY button stays enabled while a 4th-down decision waits. `resumeGame` clears the prompt and schedules the snap; at detailed the button reads PAUSE for 4 s or more, then `executePlayAsync.ts` finds the same 4th down, asks again and pauses the game. To the coach, continue did nothing. Switching to detailed makes this wait long enough to notice.
12. **New: the snap asked for ahead.** Since RED-85 (`specs/085-game-request-performance`), after a play that does not lead to the coach's 4th down, `executePlayAsync.ts` asks the server for the next snap while the replay runs (`prefetchRef`), and uses that answer only when its snap number is still the current one. A speed change does not touch it. The issue does not say whether its engine test ran with it, so the reproduction must show it is not the cause.

The issue's own reproduction (an engine test with a server that checks the snap number, changing the speed at five moments) is not in the repository: no kept test changes the speed mid-game against such a server (`useGameEngineSnap.test.ts`, `useGameEngineFourthDown.test.ts`).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Change the speed mid-game and keep watching (Priority: P1)

A coach watches his game at fast. On a drive he wants to see the plays, so he switches to detailed. The game goes on at the detailed pace. Later he switches back to fast and the plays come quicker. The game never stops on its own because of the switch.

**Why this priority**: it is the bug the owner saw.

**Independent Test**: in a running game, switch from fast to detailed and back at each moment below; the next plays keep coming at the new speed, and the server refuses no snap.

**Acceptance Scenarios**:

1. **Given** a running game at fast, **When** the coach switches to detailed between two plays, while a play is on its way from the server, while the next snap is being asked for ahead, during a play's replay on the field, during his own Replay, or right after a score or a kick, **Then** the game keeps playing and the next snap waits the detailed delay.
2. **Given** a running game at detailed, **When** the coach switches to fast at the same moments, **Then** the game keeps playing and the next snap waits the fast delay.
3. **Given** a running game, **When** the coach switches the speed several times in a row, **Then** the game keeps playing at the last speed chosen, and each play is asked for once.

---

### User Story 2 - Continue always resumes a paused game (Priority: P1)

When the game pauses, because the coach paused it, because a 4th down waits for his call, because a play failed or because the server had the game further along, the coach's way to continue resumes it, at the speed he last chose.

**Why this priority**: the owner's report is that continue did not resume the game; a pause that cannot be undone ends the game for the coach.

**Independent Test**: pause the game in each of these ways, change the speed while it is paused, then continue; the game resumes at the new speed.

**Acceptance Scenarios**:

1. **Given** a game the coach paused, **When** he changes the speed and clicks PLAY, **Then** the game resumes at the new speed.
2. **Given** a game paused on a failed play, **When** the coach clicks Try again, **Then** the play is asked for again and the game goes on.
3. **Given** a 4th-down decision on screen, **When** the coach changes the speed and then decides, **Then** the game goes on with his call, at the new speed.
4. **Given** a 4th-down decision on screen, **When** the coach clicks PLAY instead of deciding, **Then** the decision stays on screen and the button does not read PAUSE while nothing can move.
5. **Given** a game the browser brought up to date after a refused snap, **When** the coach clicks PLAY, **Then** the game goes on from where the server has it.
6. **Given** the "Reload the page to continue" banner, **When** the coach clicks Try again, **Then** the browser does not send the refused snap number again; it reads the game where the server has it and goes on from there.
7. **Given** a paused game, **When** the coach changes the speed, **Then** the game stays paused until he continues.

---

### User Story 3 - A speed chosen before the kickoff only sets the starting pace (Priority: P2)

During the coin toss the coach picks detailed. The ceremony runs as usual, the kickoff comes from the server, and the first play starts at the detailed pace.

**Why this priority**: the button is usable there today and can start the plays too early, but a coach rarely touches it in those 4 seconds.

**Independent Test**: open a new game, switch the speed during the coin toss; no play is asked for before the kickoff, and the first play waits the detailed delay.

**Acceptance Scenarios**:

1. **Given** the coin toss on screen, **When** the coach changes the speed, **Then** no play is asked for until the kickoff result is in and the plays start.
2. **Given** a speed chosen during the coin toss, **When** the plays start, **Then** they run at that speed.

---

### Edge Cases

- A speed change on the play that ends a quarter, the half or the game: the game goes on to the next quarter or ends normally.
- A speed change while FAST SIM asks to simulate the rest: the question's window covers the button; Keep playing resumes at the speed in force.
- A speed change while the coach's Replay holds the next snap: the snap waits for the Replay, then the new speed's delay applies to the next wait.
- A spectator watching another coach's game (`watchSnap`, `readWatchState`) changes the speed: the same rules apply.
- Space or Enter on a focused speed button after a click: Space only pauses or resumes; Enter changes the speed again, and the game keeps playing.
- A game reopened mid-way (`reopenedGameState` on load) is paused until PLAY, as today.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Changing the speed of a running live game, at any moment, MUST NOT pause it or stop the next plays from coming.
- **FR-002**: The next snap after a speed change MUST wait the new speed's delay: fast 500 ms, detailed 4000 ms, each plus the last play's replay (`getPlayDelay` and `replayPause`). The change MUST NOT schedule a wait from the old speed (Findings 1).
- **FR-003**: A speed change MUST NOT make the browser ask the server for a play twice or out of order, so the server never refuses a snap because of it. This covers a play in flight and the snap asked for ahead (Findings 12).
- **FR-004**: Changing the speed of a paused game MUST keep it paused; the game resumes at the new speed when the coach continues.
- **FR-005**: Every way the game pauses itself MUST resume with the coach's continue action: a 4th-down decision with a decision, a failed play with Try again, a refused snap with PLAY. PLAY during a 4th-down decision MUST NOT look like a resume that then pauses again (Findings 11); the decision stays the way on.
- **FR-006**: The speed button stays usable during the coin toss and the kickoff. A change there only sets the starting speed: it MUST NOT ask for a play before the plays start (`proceedToGamePlay`), and the first play MUST use the speed chosen (Findings 7).
- **FR-007**: After a refused snap, no new message is added: the game is brought up to date and paused, and PLAY resumes it, as today. When the "Reload the page to continue" banner shows, its Try again MUST NOT send the refused snap number again; it reads the game where the server has it (or uses the server's current snap from the refusal) and goes on from there (Findings 4).
- **FR-008**: The fix MUST be checked in the local game and on a production build (no strict mode), at fast and at detailed, at every moment of User Story 1, and every path in "Findings in the code" that pauses or stalls the game MUST be fixed or shown not to.
- **FR-009**: The fix MUST ship with tests that fail without it and pass with it (constitution II): an engine test with a server that checks the snap number like the real one, changing the speed at each moment of User Story 1 and in each pause of User Story 2, and a test for each path fixed. Each test MUST be shown to fail with its fix reverted.
- **FR-010**: The delays, the field's drawing at each speed, the coin toss timing and the screen's elements stay as they are, unless the reproduction shows one of them is the cause; then the spec is amended first.

### Key Entities

- **Speed**: fast or detailed, the two the button offers (`NEXT_SPEED` in `broadcastControls.tsx`). Instant and normal exist in the type but the coach cannot pick them.
- **Snap number**: the count of changes the server has saved for the live game. The browser sends it with each play; the server answers the previous number again and refuses any other (`stale_snap`, with its current number).
- **Pause**: `isPaused` in the engine state. Set by the coach (PLAY / PAUSE, Space, Escape, FAST SIM) or by the game (4th-down decision, failed play, refused snap, reopened game).
- **Next-snap wait**: the single timer in `useGameEngine.ts` that holds the next play for the speed's delay plus the replay, and for the coach's Replay.

## Measurement _(mandatory)_

- **Events**: none new. `live_speed_changed` (with the speed chosen) and `live_paused` already exist (`packages/website/lib/analytics/eventCatalog.ts`) and are charted on the engagement dashboard (`dashboards/engagementDashboard.ts`). `live_paused` counts only the coach's own pauses (`pauseGame`), so a pause the game makes on its own is not counted.
- **Why none**: a game that stops on its own leaves no event today, and adding one is a new feature, not this fix. The fix is checked by its tests and in the browser.
- **Dashboards**: none. No chart changes, so `/finish-issue` does not need `/sync-dashboards`.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In the browser, local and production build, switching from fast to detailed and back at each moment of User Story 1, in one game, never pauses it.
- **SC-002**: The test that reproduces the pause found in the browser fails without the fix and passes with it.
- **SC-003**: After any pause and a continue, the next play comes within the speed's delay plus the last play's replay.
- **SC-004**: In a game where the speed is changed at every moment of User Story 1, the server refuses no snap.
- **SC-005**: No play is asked for before the opening kickoff, whatever the coach does with the speed button during the coin toss.

## Assumptions

- **Player notes**: the spec has no `**Player notes**: none` line on purpose. Players see the effect (the game keeps going when they change the speed), so the title of this spec is the item in the game's "What's new".
- **Home highlight**: none. A bug fix is not a headline.
- **Design source**: none, no screen change (see above).
- The pause comes from the browser side of the live game. The server's snap check (`backgroundGameSimulationFacade.ts`) stays as it is.
- The owner's open questions were answered unattended with the proposed defaults (Clarifications); if he answers otherwise, the spec is amended before the code changes.
- A spectator's speed button behaves like the coach's and gets the same fix.
- No data fix or migration: the bug lives in the browser only.
