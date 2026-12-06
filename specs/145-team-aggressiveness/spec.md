# Feature Specification: Team Aggressiveness in the Game, by the Score, with a Coach's Choice, and a Redesigned ESC Menu

**Linear**: RED-145 (https://linear.app/redzonegame/issue/RED-145/agressividade-do-time-durante-o-jogo-pelo-placar-e-com-opcao-de-mudar)

**Feature Branch**: `lpansarini/red-145-agressividade-do-time-durante-o-jogo-pelo`

**Created**: 2026-12-05

**Status**: Draft (decided unattended on 2026-12-05; the owner confirms the decisions below)

**Input**: User description: "RED-145: Agressividade do time durante o jogo, pelo placar e com opção de mudar, e redesign do menu do ESC. Each team has an aggressiveness level in a game (conservador, equilibrado, agressivo). It changes by itself with the score and the clock: a team that trails late takes more risks (longer passes, more 4th downs tried, fewer punts), a team that leads holds the ball (more runs, more clock used). A team's starting point depends on the team. The player's coach can leave it automatic or fix a level during the game; AI teams stay automatic. The current level shows on the game screen. The ESC menu is redesigned in the live screen's look and in Portuguese, gains the aggressiveness control, and keeps its tabs. The artboards come first on the Redzone Boss Admin canvas."

## Original Issue

**RED-145: Agressividade do time durante o jogo, pelo placar e com opção de mudar, e redesign do menu do ESC**

Project: none · Labels: Feature · Milestone: none · no comments.

> Hoje o time joga do mesmo jeito do começo ao fim, esteja ganhando ou perdendo. Quero que a agressividade mude com a situação do jogo, e que o técnico possa mudar isso.
>
> **Agressividade**
>
> - Cada time tem um nível de agressividade durante a partida, por exemplo: conservador, equilibrado e agressivo.
> - O nível muda sozinho conforme o placar e o tempo. Quem está perdendo no fim arrisca mais: mais passes longos, mais 4th downs tentados, menos punts. Quem está ganhando segura a bola: mais corridas e mais relógio gasto.
> - O ponto de partida depende do time (o perfil do técnico ou do elenco), então nem todo time reage igual.
> - O técnico do jogador pode deixar no automático ou escolher um nível fixo durante a partida. Os times da IA seguem o automático.
> - O nível atual aparece na tela do jogo, para o jogador entender por que as escolhas mudaram.
>
> **Redesign do menu do ESC**
>
> O menu que abre com ESC ("Game Paused", com as abas Play-by-Play, Statistics e Decisions e o botão do AI decision maker) precisa de um redesign:
>
> - fica no mesmo visual da tela ao vivo e em português, como o resto do jogo;
> - ganha o controle de agressividade (automático ou nível fixo);
> - as abas atuais continuam.
>
> As artboards vêm antes, no canvas "Redzone Boss Admin".
>
> Agent notes
>
> - How plays are called (pass/run mix, 4th-down and punt choices) is match-engine work and lives in the private repo `LuizHAP/redzoneboss-engine`. The spec splits the work: the engine reads an aggressiveness input and bumps its version; the game stores the coach's choice, works out the automatic level from score, clock and team profile, and shows it.
> - The ESC menu: `packages/website/game/components/liveGameUi/pauseModal/pauseModal.tsx`, opened from `hooks/useGameKeyboardShortcuts/gameKeyDownHandler.ts`. It has `pauseModal.test.tsx`.
> - Measurement: events for a level change by the coach (manual vs automatic) and the menu opening.

## Clarifications

### Session 2026-12-05 (decided unattended, owner to confirm)

The owner asked for the recommended option at every decision point.

- Q: Which levels does a team have? → A: Three: conservador, equilibrado, agressivo. The coach's control adds a fourth choice, automático, which means "the game picks the level". Alternative not taken: five levels. The issue's own example has three, and a finer scale is hard to read on the scoreboard.
- Q: Where does the work live? → A: As the issue's agent notes say, in two repositories. The engine (private repository) takes an optional aggressiveness input on its play calling and on its whole-game simulation, and is published as a new version, with its own spec there. With no input, or with "equilibrado", it gives exactly today's results, so seeded games and the realism suites do not move. This repository works out the level, keeps the coach's choice, passes the level in live games, in the week's games played with them, and in instant games, and shows it. Alternative not taken: do everything in the league with no engine release. The league cannot reach the play calling inside an instant game (`instantGame/simulateInstantGame.ts`), which is how most AI-vs-AI games are played, so only the live games would change.
- Q: In which order do the two repositories land? → A: The engine's rename PR (this repository's PR #1, "chore: rename the project to redzoneboss-game", which moves the dependency to `@luizhap/redzoneboss-engine@1.0.2`) merges first. Then this change bumps `@luizhap/redzoneboss-engine` to the version that carries the aggressiveness input. Alternative not taken: bump on the old package name. The new version only exists under the new name.
- Q: How does the automatic level work? → A: Each team has a starting point from its roster (how strong its pass game is against its run game, and its overall rating). The score and the clock then move the level: trailing late pushes it toward agressivo, and the bigger the deficit and the less time left, the sooner; leading late pushes it toward conservador. The plan sets the exact thresholds and tests them. Nothing new is stored in the database. Alternative not taken: a stored coach profile. No coach entity exists in the schema, and the issue allows "coach or roster".
- Q: What can the player's coach do? → A: Each game starts on automático. The coach may fix a level in the ESC menu at any time, or go back to automático. The choice lasts until changed or until the game ends. It is kept with the live game, so it survives a reload and "Sim to end". AI teams are always on automático, and so is the player's opponent.
- Q: Where does the level show? → A: On the live screen's scoreboard, next to each team, for both teams. A small marker shows when the coach fixed it. When a level changes during the game, the screen says so once, as it happens. Text in Portuguese.
- Q: What about the client's own automatic punt? → A: Today, on 4th down the player's team punts without asking when it is past midfield on its own side and the distance is above 2 (`executePlayAsync.ts`). That follows the level: with agressivo the screen asks (or lets the coach decide, when "IA decide" is on) instead of punting by itself. With conservador it keeps punting by itself. Alternative not taken: leave the rule fixed. The player would see "agressivo" and still be punted from their own 40.
- Q: How far does the ESC redesign go? → A: The menu's own window: the broadcast look of the live screen (spec 078 left the pause window out), Portuguese for its title, tabs, buttons and empty states, and the aggressiveness control. The tabs keep their content: the play-by-play, the statistics and the 4th-down prompt keep the text they have today, which belongs to other issues. Alternative not taken: translate all of the live screen. The issue asks for the menu only.
- Q: The menu opens only with the ESC key. What about a phone? → A: A phone has no ESC key, and the menu opens there only by itself on a 4th-down prompt. Since the aggressiveness control lives in the menu, the live controls get a "Menu" button that opens the same menu. Added by the spec, not the issue; it is the only way a phone player reaches the control.
- Q: When does a changed choice take effect? → A: From the first play the server has not called yet. The client already asks for the next play during the replay of the last one (`executePlayAsync.ts`), so the server may have called that play before the menu opens. That play keeps the level it was called with, and the menu says the new level starts "a partir da próxima jogada" when this is the case. Alternative not taken: take back the play already called. The server never rewrites a played play.
- Q: Does the level change defense? → A: No. The issue names the offense's choices: the run and pass mix, deep passes, 4th downs, punts and the clock. A team's level is used on the snaps where it has the ball.
- Q: Which events? → A: As in the Measurement section.

### Session 2026-12-05 (owner confirmed the plan's defaults)

- Q: Does the change notice announce the coach's own pick? → A: No. It announces only a level that changes by itself with a played snap. The chip and the menu already show the coach's pick.
- Q: Do the seeded snapshots move? → A: No. The existing seeded tests run with the automatic level off, so they stay byte-identical, and a new snapshot covers the automatic level on.
- Q: Can the coach pick a level before the opening kickoff? → A: No. The control is disabled until the live game is saved on the server.
- Q: What if the automatic level moves a league-wide stat out of its NFL band? → A: The work stops and the owner is told. Nothing is retuned unattended.

### Session 2026-12-06 (owner chose the recommended option)

- Q: The live path sets each play's clock itself (a random 15 to 34 seconds when the clock runs), so the level changed the play calls but not the clock in live games. Should the live clock follow the level? → A: Yes. When the clock keeps running after a play, an aggressive offense uses fewer seconds and a conservative one more, so a leader burns the clock and a trailer saves it, as the issue asks. With no level (the facade's `'off'` option) the clock is exactly today's, so the seeded snapshots do not move. Alternative not taken: leave the live clock alone and open another issue.

## Design source

Artboards on the "Redzone Boss Admin" canvas (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page Carreira, published 2026-12-05:

- "Menu de pausa · redesign (RED-145)" (`PauseMenuRed145`, https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz#artboard-PauseMenuRed145): the menu on a desktop, dark, over the dimmed live screen. Title "Pausa", the "IA decide" switch and the aggressiveness control above the tabs (so they show on every tab), the tabs "Jogadas", "Estatísticas", "Decisões", "Agora: Equilibrado" under the control, the "a partir da próxima jogada" note, the footer "ESC para voltar ao jogo".
- "Menu de pausa · celular, tema claro (RED-145)" (`PauseMenuRed145Phone`, https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz#artboard-PauseMenuRed145Phone): the same menu at phone width, light theme, one column, the four choices in a 2×2 grid, 44 px targets, and the "Menu" button in the live controls.
- "Placar · nível de agressividade (RED-145)" (`ScoreboardAggressivenessRed145`, https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz#artboard-ScoreboardAggressivenessRed145): the scoreboard with each team's level (a chip with three bars), the fixed level with a lock tag, the one-time notice "TB passou para Agressivo (modo Automático)", which leaves after 5 seconds, and the phone strip, where the level moves under the bar.

The menu uses the broadcast `--bc-*` tokens of `globals.css`. The build follows these boards. Where it differs, the plan says why.

## Findings in the code

Read on 2026-12-05. Paths are under `packages/`.

- **How plays are called today.**
  - `league/src/services/backgroundGameSimulation/chooseBackgroundPlay.ts` calls the match engine's play caller with the down and distance, the clock, the score difference, the red zone and the timeouts. It never looks at team attributes and has no level to read.
  - The caller already reacts to the score and the clock a little: it hurries late, kneels, and trailing teams late are forced to go. It makes the 4th-down choice from the shared calibration (`FOURTH_DOWN.GO_FOR_IT_RATES`).
  - The time a play takes is set inside the engine. The league already rewrites it after a play in `workerTimeouts.ts`.
- **Who calls which play in a live game.**
  - `backgroundGameSimulationFacade.ts` (`playLivePlay`, `playBackgroundPlay`): every play of the player's team that is not a 4th-down decision is called by the server on `auto`. The client sends only `auto`, `punt` or `field_goal` and the tactical decision. AI teams' games in the background use `chooseBackgroundPlay` too.
  - `clientPlayCall.ts` turns a kick asked for out of place into `auto`.
- **Instant games.** `league/src/services/instantGame/simulateInstantGame.ts` (`simulateGame`, `simulateGameQuick`) runs the engine's own match loop, which calls plays itself. The league cannot reach those calls without an engine input. They play the week's AI-vs-AI games when a week closes.
- **Team data.** No coach, tendency or game plan exists in the schema. The worker holds each team's `SimulationTeamRoster` (`BackgroundGameWorker.sharedHomeRoster`, `sharedAwayRoster`), with player attributes and overall ratings. The coach decider ("IA decide") exists only in the client (`useGameEngine.ts`, `executePlayAsync.ts`).
- **What is stored with a live game.** `league/src/services/backgroundGameSimulation/liveGameStore/situationSchema.ts` is the zod schema of `live_games.situation` (jsonb). An optional field needs no migration, as `seedVariation` showed.
- **The server action.** `website/game/server/actions/games/playSnap.ts` takes `{gameId, playType, tacticalDecision?, snap?}` and sends the server event `play_called`.
- **The next snap is asked early.** `website/game/lib/gamePlay/executePlayAsync.ts` asks the server for the next snap during the replay of the last, and `catchUpLiveGame.ts` shows how the client drops it and reads the game again when the server moved on.
- **What the client reads.** `LiveGameStateView` (`league/.../backgroundGameSimulation/types.ts`) is the situation the live endpoint returns, and `website/game/lib/gamePlay/serverGameState.ts` maps it to the client. The scoreboard is `website/game/components/liveGameUi/broadcastScoreboard/broadcastScoreboard.tsx` with `scoreboardTeam.tsx`.
- **The ESC menu today.** `website/game/components/liveGameUi/pauseModal/pauseModal.tsx` is 246 lines (the limit is 200), in the old shadcn look and in English: "Game Paused", tabs "Play-by-Play", "Statistics", "Decisions", and an "AI: ON/OFF" button. It has `pauseModal.test.tsx`.
  - `hooks/useGameKeyboardShortcuts/gameKeyDownHandler.ts` opens and closes it on ESC. `useGameKeyboardShortcuts.ts` also opens it by itself on a 4th-down prompt, unless "IA decide" is on. `broadcastOverlays.tsx` renders it.
  - No button opens it. The help footer says "ESC Details" (`broadcastHelpFooter.tsx`).
  - It counts a tab with `feature_used` (`live.pause_menu_tab`). `live_coach_decides_toggled` and `fourth_down_decision` exist.
- **Tests that move with default behaviour.** The seeded snapshots (`backgroundGameSimulation/__snapshots__/seededLiveGame.week.json`, `seededCareerInjuries.week.json`) and the tests of play calling, kick requests, timeouts and the steered finish. Since "equilibrado" is today's behaviour, they must not move.
- **The engine today.** The installed version is `@luizhap/endzone-engine@1.0.1`. The engine repository is renamed to `@luizhap/redzoneboss-engine` (1.0.2, a rename only). It has no aggressiveness concept. Publishing is a version bump, a tag, and the engine's own CI.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Teams play differently as the score and the clock change (Priority: P1)

A coach watches a game. A team that trails late starts passing longer, goes for 4th downs more and punts less. A team that leads late runs more and burns the clock. A team that is strong at passing starts the game more willing to throw than a team that is strong at running. This holds in the player's own live game, in the other games of the week played with them, and in the games the week plays instantly.

**Why this priority**: it is the point of the issue. Without it, the level has nothing to show or to choose.

**Independent Test**: simulate many games (and many snaps from fixed situations) with a team trailing by 10 in the 4th quarter, and the same team leading by 10. Check, against bands, that the trailing team passes more, goes for it more on 4th down and punts less, and that the leader runs more and uses more clock per play. Check that a game with no level, or with "equilibrado", gives exactly today's results for the same seed.

**Acceptance Scenarios**:

1. **Given** a team trailing by 10 with 4 minutes left, **When** it has the ball, **Then** its level is agressivo and, over many snaps, it passes more, tries more 4th downs and punts less than it does when the score is tied.
2. **Given** a team leading by 10 with 4 minutes left, **When** it has the ball, **Then** its level is conservador and, over many snaps, it runs more and uses more clock per play than when the score is tied.
3. **Given** a tied game in the first quarter, **When** two teams with the same roster profile play, **Then** both start on equilibrado.
4. **Given** two teams, one strong at passing and one strong at running, **When** the game starts tied, **Then** their starting levels may differ, and the pass-strong team is the more aggressive.
5. **Given** the same seed, **When** the game is played with no level, or with equilibrado on both teams, **Then** every play is exactly the play of today.
6. **Given** a game between two AI teams played instantly when a week closes, **When** one team trails late, **Then** its play calling follows the level, as in a live game.
7. **Given** a game the player watches, **When** the offense changes, **Then** each team's own level is used on its own snaps.

---

### User Story 2 - The coach fixes a level and sees the current one (Priority: P2)

The player opens the ESC menu and picks Conservador, Equilibrado or Agressivo for their team, or goes back to Automático. The scoreboard shows each team's current level, with a marker where the coach fixed it, and tells the player once when a level changes. A coach that leads by 3 with 5 minutes left can fix conservador, and the team keeps the ball on the ground even when the automatic level would have changed.

**Why this priority**: it is the second half of the issue, the "técnico pode mudar isso", and it makes the first half understandable. It needs the level to exist first.

**Independent Test**: in a live game, fix agressivo from the menu, snap, and check that the scoreboard shows "Agressivo" with the marker for the player's team and that the server called the play at that level. Reload, and check the choice is still there. Choose Automático, and check the scoreboard follows the score again.

**Acceptance Scenarios**:

1. **Given** a live game on Automático, **When** the coach picks Agressivo in the menu, **Then** the player's team shows "Agressivo" with the fixed marker on the scoreboard, and its plays from the first play the server has not called yet use that level.
2. **Given** a fixed level, **When** the score changes so that the automatic level would differ, **Then** the team keeps the fixed level.
3. **Given** a fixed level, **When** the coach picks Automático, **Then** the marker goes away and the level follows the score and the clock again.
4. **Given** a fixed level, **When** the page is reloaded or the coach uses "Sim to end", **Then** the choice is still in force.
5. **Given** the opponent, **When** the coach fixes a level for their own team, **Then** the opponent stays on Automático and the menu offers no control for it.
6. **Given** a level changes by itself during the game, **When** the next play ends, **Then** the screen says once which team changed to which level, in Portuguese.
7. **Given** the next play was already called during the replay, **When** the coach fixes a level, **Then** the menu says the new level starts "a partir da próxima jogada", and the play already called keeps its level.
8. **Given** the player's team is on its own side of midfield on 4th and 8, **When** the level is conservador, **Then** the team punts without asking, as today. **When** the level is agressivo, **Then** the screen asks (or the coach decides, with "IA decide" on) instead of punting.

---

### User Story 3 - The ESC menu looks like the live screen and speaks Portuguese (Priority: P3)

The menu keeps its three tabs and its coach switch, in the live screen's broadcast look, in Portuguese, with the aggressiveness control added. On a phone the player opens it with a "Menu" button, since there is no ESC key.

**Why this priority**: it is the issue's second part. The aggressiveness control needs a place, so the window is built with it, but the old window already works for the rest.

**Independent Test**: open the menu with ESC and check the title "Pausa", the tabs "Jogadas", "Estatísticas" and "Decisões", the "IA decide" switch and the aggressiveness control, all in the broadcast look. On a phone width, open it with the "Menu" button and check it fits.

**Acceptance Scenarios**:

1. **Given** a live game, **When** the player presses ESC, **Then** the menu opens in the broadcast look with its title, tabs, switch and control in Portuguese, and the game is paused.
2. **Given** the menu is open, **When** the player picks a tab, **Then** the tab shows the same content as today (the play-by-play, the statistics, the 4th-down prompt).
3. **Given** a 4th-down prompt for the player, **When** it appears, **Then** the menu opens by itself on "Decisões", as today, unless "IA decide" is on.
4. **Given** the menu is open, **When** the player presses ESC or clicks outside, **Then** it closes and the game resumes, as today. **When** a decision is pending, **Then** it does not resume.
5. **Given** a phone, **When** the player taps "Menu" in the live controls, **Then** the same menu opens and fits the screen in the light and the dark theme.
6. **Given** the menu is open, **When** the coach flips "IA decide", **Then** it behaves as the "AI: ON/OFF" button did.

---

### User Story 4 - The owner sees how coaches use the control (Priority: P3)

The owner sees, in the engagement dashboard, how often the menu is opened and how often coaches fix a level or go back to automatic, and which level they pick.

**Why this priority**: constitution VI asks for it, but nothing depends on it.

**Independent Test**: open the menu, fix a level and go back to automatic in a test, and check the three events with their properties. Run `catalogCoverage.test.ts`.

**Acceptance Scenarios**:

1. **Given** the menu is closed, **When** it opens, **Then** one `live_pause_menu_opened` is sent, with how it opened.
2. **Given** the coach changes the choice, **When** the change is saved, **Then** one `live_aggressiveness_changed` is sent.
3. **Given** the server calls a play in the player's game, **When** it is sent, **Then** `play_called` carries the level the offense played at.

### Edge Cases

- **No roster for a team.** The starting point is equilibrado. A game never fails for the lack of a profile.
- **The level in a game started before this release.** A live game with no stored choice is on Automático. Its plays from then on follow the level.
- **Overtime.** The score and the clock rules apply to the overtime period. The plan names how the clock is read there.
- **Kneel and spike.** Plays the engine already calls to run the clock stay as they are. The level changes nothing about them.
- **Two-point tries and the extra point.** Not part of play calling by level.
- **The choice is refused by the server** (the game is over, or not the player's). The control says so and keeps the old level. It never shows a level the server does not hold.
- **The player changes the level twice before the server answers.** The last choice wins.
- **A reload between a choice and the next snap.** The choice is read from the saved game.
- **Two windows.** The second window gets the stored level the next time it reads the game, as it gets the score.
- **"IA decide" on.** The coach's 4th-down decisions follow the level, as the server's own calls do.
- **Phone width.** The scoreboard's level does not push the score or the clock off the bar. The menu fits at 360 pixels wide.
- **Light and dark theme.** Both are drawn, as the live screen does.
- **A level that does not change.** No notice shows.

## Requirements _(mandatory)_

### Functional Requirements

**Engine (private repository, its own spec)**

- **FR-001**: The match engine MUST accept an optional aggressiveness level (conservador, equilibrado, agressivo) for each team on its offensive play calling and on its whole-game simulation.
- **FR-002**: With no level, or with equilibrado, the engine MUST give exactly the results it gives today for the same seed.
- **FR-003**: A more aggressive level MUST make the offense pass more and longer, go for 4th downs more often and punt less, and use less clock per play when the clock runs. A more conservative level MUST do the opposite: more runs, fewer long passes, more punts, more clock used.
- **FR-004**: The engine MUST be published as a new version, with a test that shows each effect over a large sample as bands, never exact values (constitution II).
- **FR-005**: This repository MUST depend on that version under `@luizhap/redzoneboss-engine`, after PR #1 (the rename) has merged.

**The automatic level**

- **FR-006**: The game MUST work out each team's level with no new stored data, from the team's roster profile, the score difference from that team's side, and the quarter and clock.
- **FR-007**: A team that trails late MUST move toward agressivo, sooner when the deficit is bigger and the time shorter. A team that leads late MUST move toward conservador. In a tied game early, the level is the team's starting point.
- **FR-008**: A team's starting point MUST come from its roster (the strength of its pass game against its run game, and its overall rating). Teams with different rosters MAY start on different levels.
- **FR-009**: The automatic level MUST be a pure function of those inputs, with the thresholds set in the plan and tested. Equal inputs give an equal level.
- **FR-010**: A team's level MUST be used on the snaps where it has the ball. The defense is unchanged.
- **FR-011**: AI teams, and the player's opponent, MUST always be on automático.

**Where the level is applied**

- **FR-012**: The server MUST pass the level to the engine's play calling for every play it calls in a live game: the player's team's `auto` plays, the opponent's plays, and the background games of the week.
- **FR-013**: The server MUST pass the level to the games the week plays instantly (AI-vs-AI, at the week's close and when a game is simulated), so those games follow it too.
- **FR-014**: The server's 4th-down choice for the player's team (when "IA decide" is on, or when the client leaves the decision to it) MUST follow the level.
- **FR-015**: The client's own automatic punt (past midfield on its own side, distance above 2) MUST follow the level: with agressivo it asks or lets the coach decide instead of punting by itself; with conservador and equilibrado it punts as today.

**The coach's choice**

- **FR-016**: Each live game MUST start on automático for the player's team.
- **FR-017**: The coach MUST be able to fix conservador, equilibrado or agressivo, or go back to automático, at any time the menu is open.
- **FR-018**: The choice MUST be saved with the live game, in its situation, and MUST survive a reload and "Sim to end". It ends with the game. The saved field is optional, so a live game with none is on automático, and no migration is needed.
- **FR-019**: A server action MUST save the choice for the player's own live game only. It MUST refuse a finished game, another player's game and an unknown level, and never change the opponent's.
- **FR-020**: A saved choice MUST apply from the first play the server has not called yet. When the next play was already called during a replay, the menu MUST say the new level starts "a partir da próxima jogada".

**What the player sees**

- **FR-021**: The live screen's scoreboard MUST show each team's current level, in Portuguese, next to the team. A level the coach fixed MUST show a marker.
- **FR-022**: When a team's level changes during the game, the screen MUST say so once, with the team and the new level, and MUST NOT repeat it.
- **FR-023**: The live endpoint's situation MUST carry each team's level and whether the coach fixed it, so a reopened game shows them before the first snap.
- **FR-024**: The client MUST NOT work out a level itself. It shows what the server sent (constitution IV). The only client rule is FR-015, which asks the server's level.

**The ESC menu**

- **FR-025**: The menu MUST use the live screen's broadcast look and tokens, in the light and the dark theme, and MUST be written in Portuguese: the title "Pausa", the tabs "Jogadas", "Estatísticas" and "Decisões", the switch "IA decide", its hint, the empty state and the footer.
- **FR-026**: The menu MUST keep its three tabs and their content (the play-by-play, the statistics, the 4th-down prompt), its auto-open on a 4th-down prompt (unless "IA decide" is on), and its close and resume on ESC or a click outside.
- **FR-027**: The menu MUST hold the aggressiveness control: Automático, Conservador, Equilibrado, Agressivo, with the level the automatic mode is using now. The control MUST be for the player's team only.
- **FR-028**: The live controls MUST have a "Menu" button that opens the same menu, so a phone player reaches it.
- **FR-029**: The menu MUST be split into files that respect the 200-line limit, with its pieces in `pauseModal/components/`.
- **FR-030**: The menu MUST fit at 360 pixels wide.

**Measurement and tests**

- **FR-031**: The feature MUST send the events and chart changes of the Measurement section.
- **FR-032**: Every requirement above MUST have a test that fails without the change (constitution II): the level function, the game's use of it in live, background and instant games, the saved choice, the refusals, the scoreboard, the notice, the client's punt rule, the menu and the events.
- **FR-033**: The seeded snapshots and the realism suites MUST NOT move when the level is equilibrado or absent.
- **FR-034**: In a live game, when the clock keeps running after a play, the seconds the play uses MUST follow the offense's level in force: fewer with agressivo, more with conservador, today's with equilibrado. The change is bounded (the clock never runs past the end of the period, and a play still uses a plausible number of seconds). With no level passed the clock MUST be exactly today's.

### Key Entities

- **Aggressiveness level**: conservador, equilibrado or agressivo. Each team has one at any moment of a game.
- **Coach's choice**: automático (the default) or a fixed level, for the player's team in one live game. It lives in the live game's situation.
- **Team profile**: what a roster says about a team's starting level (pass game against run game, overall rating). Worked out from the roster, never stored.
- **Level in force**: the level a team's plays use at a snap, from the coach's choice or from the automatic rule.
- **Pause menu**: the window the ESC key or the "Menu" button opens, with its tabs, the "IA decide" switch and the aggressiveness control.

## Measurement _(mandatory)_

- **Events** (typed in `lib/analytics/eventProperties.ts`, described in `eventCatalog.ts`):
  - `live_aggressiveness_changed` (browser, through `trackEvent`): `from` and `to` are the coach's choice (`auto`, `conservative`, `balanced`, `aggressive`), `mode` is `manual` when the coach fixed a level and `automatic` when the coach went back to automático, `level` is the level in force after the change, `quarter` and `score_diff` (the player's team's, at the time) say when. Sent when the server accepts the change.
  - `live_pause_menu_opened` (browser): `trigger` is `esc`, `fourth_down` (it opened by itself) or `button` (the "Menu" button).
  - `play_called` (server, exists): gains `aggressiveness`, the level the offense played at on that play. It lets the owner see how often each level is in force, fixed or automatic.
  - No event for a level that changes by itself: `play_called` already carries it per play, and an event per change would be noise.
- **Features**: none new. The existing `live.pause_menu_tab` keeps counting tab picks.
- **Dashboards**: in the engagement dashboard (`lib/analytics/dashboards/engagementDashboard.ts`), in Portuguese like the rest:
  - "Menu de pausa abertos": `live_pause_menu_opened` per day, by `trigger`.
  - "Agressividade escolhida pelo técnico": `live_aggressiveness_changed` per day, by `to`, with the players who changed it (`dau`).
  - "Jogadas por nível de agressividade": `play_called` by `aggressiveness`.
  - `catalogCoverage.test.ts` MUST pass.
- **Reading the effect**: the share of live games where the coach fixes a level at least once (the changed events over `game_started`), and whether coaches who fix a level finish their games more often than those who do not. With a closed beta's few accounts, the owner reads it as a direction, not a proof.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`, since the merge changes the analytics.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Over a large sample of simulated snaps, a team trailing by 10 in the 4th quarter with 4 minutes left passes more, goes for 4th down more often and punts less than the same team tied, and a team leading by 10 runs more and uses more clock per play, each inside the engine's reference bands.
- **SC-002**: With no level or with equilibrado, a seeded game plays exactly as before: the seeded snapshots and the engine's realism suites do not change.
- **SC-003**: In tests, 100% of plays called by the server in a live game, in the week's background games and in instant games receive the team's level in force.
- **SC-004**: In screen tests, the scoreboard shows each team's level, the fixed marker appears only for a choice the coach made, and a level change shows its notice once.
- **SC-005**: In tests, a fixed level survives a reload and "Sim to end", and the opponent never leaves automático.
- **SC-006**: The menu has no English text of its own, every file of it is at most 200 lines, and it fits at 360 pixels wide in both themes (checked in the running app at `localhost:3000/play` and against the artboards).
- **SC-007**: Each change of the choice sends exactly one `live_aggressiveness_changed`, each opening one `live_pause_menu_opened`, and `catalogCoverage.test.ts` passes. After `/sync-dashboards` the three charts answer in Redzone's PostHog.
- **SC-008**: Within four weeks of the merge, the owner can read in PostHog how many coaches fixed a level and which level they picked.

## Assumptions

- **Player notes**: the feature is player-visible, so the header carries no `Player notes: none` line.
- **Home highlight**: none in the header, on purpose. Proposal for the owner, in Portuguese: `**Home highlight**: Agressividade do time — O time arrisca ou segura a bola conforme o placar, e você escolhe o estilo no menu.`
- **Mixed language.** The menu's window is in Portuguese, and most of the live screen is still English. The issue asks for the menu only; the owner accepts the mix until the game is translated.
- **The tabs' content keeps its English** (the play-by-play commentary, the statistics, the 4th-down prompt). It belongs to other issues.
- **Artboards** are on the canvas (Design source). The browser check compares the build with them.
- **The engine work has its own spec** in the engine repository, written when this one is planned. This spec states only what the engine takes in and what comes out.
- **PR #1 merges first.** If it does not, this change cannot bump the engine, and the plan says so before any code.
- **Defense is out of scope.** Blitz and coverage by level are another issue.
- **A "Menu" button is added** for phones (FR-028), though the issue names only ESC.
- **The score difference and the clock are read at each snap.** The plan decides whether the level is held for a few plays to avoid flipping; the notice of FR-022 MUST NOT flicker.
- **Existing live games** in progress at the release start on automático.
