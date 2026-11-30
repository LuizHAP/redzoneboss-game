# Feature Specification: Retention: Guided First Game on the First Visit

**Linear**: RED-129 (https://linear.app/redzonegame/issue/RED-129/retencao-primeira-partida-guiada-no-primeiro-acesso)

**Feature Branch**: `lpansarini/red-129-retencao-primeira-partida-guiada-no`

**Created**: 2026-11-28

**Status**: Draft (clarified unattended on 2026-11-28; the owner confirms the decisions below)

**Input**: User description: "RED-129: Retenção: primeira partida guiada no primeiro acesso. On an account's first live game, show a short skippable trail of at most 4 steps, each anchored to the real element on the screen: the snap, calling the play, the 4th-down decision, the speed. Shown once per account, with the state stored on the server, and with 'Pular' and 'Rever' in Help. Reuse `tutorialOverlay`, `tutorialTooltip` and `welcomeModal` if they fit, otherwise replace them and remove the dead code. Send `tutorial_shown`, `tutorial_step_completed` and `tutorial_skipped` and chart them. Portuguese text. Screen tests for show, skip and no repeat."

## Original Issue

**RED-129: Retenção: primeira partida guiada no primeiro acesso**

Project: Modo Carreira · Labels: Feature · Priority: Urgent · Milestone: none · one comment
(below), which raised the priority.

> ## Contexto
>
> Diagnóstico de retenção (PostHog, 30 dias, amostra pequena): 4 contas novas, as 4 iniciaram uma partida, só 2 terminaram e 2 voltaram em outro dia. A perda está dentro da primeira partida, não antes dela. No código, `WelcomeModal` e `TutorialOverlay` existem mas não são montados em nenhum lugar; só o `QuickStartGuide` aparece na tela de ajuda. O primeiro acesso não explica nada.
>
> ## Escopo
>
> - Na primeira partida de uma conta, mostrar uma trilha curta e dispensável: o que é o snap, como chamar a jogada, o que é a decisão de 4th down e a velocidade. Máximo de 4 passos, cada um ligado ao elemento real da tela.
> - Mostrar uma só vez por conta (estado guardado no servidor, não no navegador), com "Pular" e "Rever" na ajuda.
> - Reaproveitar `tutorialOverlay`, `tutorialTooltip` e `welcomeModal` se servirem; senão, substituir e remover o código morto.
> - Opcional, decidir com Produto: primeira partida com quartos mais curtos (o motor tem `quarterLength`, hoje 15). Só se a medição mostrar que a duração é o problema.
>
> ## Critérios de aceite
>
> - Uma conta nova vê a trilha na primeira partida e não a vê na segunda.
> - Pular a trilha nunca bloqueia o jogo; funciona no celular.
> - Os eventos `tutorial_shown`, `tutorial_step_completed` e `tutorial_skipped` existem (veja a issue de eventos).
> - Texto em português.
> - Teste de tela cobrindo mostrar, pular e não repetir.
>
> ## Esforço e riscos
>
> M (1 a 2 semanas). Riscos: tutorial longo demais afasta mais; amostra de 4 contas é pequena para provar efeito, então medir antes e depois. Não mexe no motor, exceto o quarto curto opcional (nesse caso, calibragem de 200 jogos).
>
> ## Dependências
>
> Fazer depois da issue de eventos de funil (para medir o efeito). Relacionada à [RED-128](https://linear.app/redzonegame/issue/RED-128/central-menos-rolagem-blocos-nas-abas-certas) (mesma tela Central, só se a trilha começar nela). Decisão do fundador: nenhuma.

Comment by Luiz Pansarini, 2026-11-26:

> **Prioridade máxima (decisão do CEO, 26/11):** o jogo já está aberto ao público e entra tráfego sem tutorial. A primeira partida guiada sobe para o topo do quadro, junto com RED-131 e RED-130. Continua dependendo da RED-130.

## Clarifications

### Session 2026-11-28

The owner was away. Each answer below was decided unattended, taking the most conservative
reasonable reading. The owner confirms or changes each one before `/speckit-plan`.

- Q: Shorter quarters in the first game? → A: Out of scope. The issue makes it optional and asks
  for measurement first. Nothing in the engine changes. Decided unattended; owner to confirm.
- Q: Where does the trail start: the Central or the live game? → A: On the live game screen
  (`/play/game/<id>`), not the Central. So RED-128 is not touched. Decided unattended; owner to
  confirm.
- Q: What is "the first game"? → A: Any live game of the player's own team that the account opens
  while it has never finished or skipped the trail. A game simulated at once from the Central, or
  a watched game (`/play/watch`), does not count and shows nothing. If the player leaves in the
  middle of the trail, the next live game shows it again from step 1. Decided unattended; owner to
  confirm.
- Q: Accounts that already exist when this ships have played already. Do they see the trail? →
  A: No. The migration marks every account that exists at that moment as done. They can still
  open it with "Rever" in Help. Only accounts created after the release see it on their own.
  Decided unattended; owner to confirm.
- Q: The player does not call plays: the server calls every play except the player's 4th-down
  decisions (Findings). What does step 2, "how to call the play", say? → A: It tells the truth:
  the team's staff calls each play, and the play appears in the caption under the field. It
  points to that caption. The 4th-down step then says what the player does decide. Decided
  unattended; owner to confirm.
- Q: A 4th-down decision appears only when the player's team faces one, often many plays in. How
  can that step point to a real element at the start? → A: It points to the down and distance on
  the scoreboard (`down-chip`), which is on screen from the first play, and explains that on the
  team's 4th down the game stops and the player picks go for it, punt or field goal. So the four
  steps run together, in the issue's order, before the first snap. Decided unattended; owner to
  confirm.
- Q: The game starts by itself after the coin toss and kickoff. When does the trail appear? → A:
  When the kickoff is over and the first play is about to run. The game holds there while the
  trail is on screen and runs again on its own when the trail ends or is skipped. A game the
  player reopens in the middle opens paused already, so the trail appears at once. Decided
  unattended; owner to confirm.
- Q: Help is not reachable from any screen today (`HelpMenu` is mounted nowhere). Where does
  "Rever" live? → A: On the Help screen, as a new card. The account menu in the header gains a
  "Help" item that opens it, on every game screen and on the phone. Decided unattended; owner to
  confirm.
- Q: What does "Rever" do, given the trail belongs to a live game? → A: It sets the account's
  trail back to due. The trail then appears in the next live game the account opens, marked as a
  replay. The card says so in one line. Decided unattended; owner to confirm.
- Q: The game is in English. Which text is Portuguese? → A: The trail (titles, texts, buttons) and
  the new Help card are Portuguese, as the issue asks. The rest of the game stays English,
  including the new menu item "Help", which matches its neighbours "Profile" and "What's new".
  Decided unattended; owner to confirm.
- Q: Reuse or replace the old components? → A: `WelcomeModal` does not fit: it adds a fifth screen
  before the trail and keeps "don't show again" in the browser. It is removed. `TutorialOverlay`
  fits the idea (a dim layer, a highlight on the real element, a card with the step), but it is
  2.7 times the 200-line limit, in English, and reacts to ESC on its own. The plan reuses its
  behaviour in files that meet the style guide, or replaces it. Either way only one overlay
  remains: `TutorialTooltip` and the other unused tutorial code go (FR-020). Decided unattended;
  owner to confirm.
- Q: The Profile screen has a "Replay Tutorial" button that restarts the old, disabled tutorial
  and does nothing visible. Keep it? → A: No. It is removed with the old tutorial; "Rever" lives
  in Help, as the issue says. Decided unattended; owner to confirm.
- Q: RED-130 catalogued the three events as browser events. Constitution VI wants outcome events
  from the server. Which? → A: Browser, as RED-130 defined them; the step clicks only exist in the
  browser. The server-stored state is the record of who finished or skipped. Each event gains one
  property, `replay`, so a "Rever" does not count as a first view. Decided unattended; owner to
  confirm.

### Session 2026-11-28 (plan decisions, during the build)

- Q: The chart builders filter on strings and booleans only. How does the steps funnel tell the
  four steps apart? → A: By the step's id (`snap`, `play_call`, `fourth_down`, `speed`), which maps
  one to one to `step_number` 1 to 4; FR-023 is amended to say so. Decided unattended; owner to
  confirm.
- Q: What does Rever do on an account that never finished the trail? → A: Nothing changes on the
  server: only a `done` account becomes `replay`, so a `due` account's next showing still counts as
  a first view. The player sees the same confirmation. Decided unattended; owner to confirm.
- Q: The Help card's board proposes other lines than FR-014 and FR-015. Which? → A: The spec's
  lines (plan.md, Decisions to confirm 1). Decided unattended; owner to confirm.

## Design source

Required, and not drawn yet. The trail adds an overlay to the live game, and Help and the account
menu gain items, so the artboards on the "Redzone Boss Admin" canvas
(https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz) come before `/speckit-plan`. Needed boards,
each on desktop (1280) and phone (390):

1. **Guided game · 1 O snap**: the live game paused after the kickoff, dim layer, highlight on the
   PLAY/PAUSE button, step card "1 de 4" with Próximo and Pular.
2. **Guided game · 2 A jogada**: highlight on the play caption under the field.
3. **Guided game · 3 O 4th down**: highlight on the down and distance in the scoreboard.
4. **Guided game · 4 A velocidade**: highlight on the speed button, the last button reads Jogar.
5. **Help · Rever**: the Help screen with the new "Primeira partida guiada" card and its
   confirmation line after "Rever".
6. **Account menu · Help**: the header's account menu with the new "Help" item (phone is enough).

The build follows the boards. The copy below (FR-005) is a draft until the boards fix it.

## Findings in the code

What the spec builds on, read on 2026-11-28 on `origin/main` (`81a11366`), all paths under
`packages/website/` unless named otherwise:

- **The live game screen.** `app/play/game/[gameId]/page.tsx` loads `getGamePage`
  (`game/server/data/games/getGamePage.ts`, type `GamePage` in `game/server/data/games/types.ts`)
  and renders `LiveGameScreen` (`game/screens/liveGameScreen/liveGameScreen.tsx`), which keeps its
  first props and renders `LiveGameBroadcast` (`game/components/liveGameUi/liveGameBroadcast.tsx`).
  The watched game (`app/play/watch/[gameId]/page.tsx`) uses the same broadcast with `spectator`.
- **The game runs by itself.** `useCoinTossCeremony` (`game/hooks/useCoinTossCeremony/`) draws the
  coin toss, asks for the kickoff and calls `proceedToGamePlay` with no click.
  `proceedToGamePlay` (`game/lib/gamePlay/useGameEngine.ts`) sets `isPlaying` and schedules the
  first snap before React renders. A game reopened in the middle opens with `isPaused: true`
  (`game/lib/gamePlay/reopenedGame.ts`). A finished game opens with `openedFinished`.
- **The snap.** The PLAY/PAUSE button is the first button of `BroadcastControls`
  (`game/components/liveGameUi/broadcastFieldCard/components/broadcastControls/broadcastControls.tsx`,
  `data-testid="broadcast-controls"`). It is disabled during the coin toss and kickoff.
- **The play call.** The player does not pick plays. `executePlayAsync.ts` (`game/lib/gamePlay/`)
  asks the server for `auto` on every snap, except the player's 4th-down decisions and the
  automatic punt deep in their own half. The play run shows in `PlayCaption`
  (`.../broadcastFieldCard/components/playCaption/playCaption.tsx`, `data-testid="caption-text"`).
- **The 4th down.** On the player's 4th down (outside their own deep half, AI decision maker off),
  `executePlayAsync.ts` pauses the game and raises a `fourth_down` prompt with Go for it, Punt and,
  in range, Field Goal. `useGameKeyboardShortcuts` opens the pause modal on its "Decisions" tab
  (`game/components/liveGameUi/pauseModal/pauseModal.tsx`, `tacticalPrompts.tsx`). The down and
  distance is always on the scoreboard: `ScoreboardClock`
  (`.../broadcastScoreboard/components/scoreboardClock/scoreboardClock.tsx`,
  `data-testid="down-chip"`), shown only while the game is in play.
- **The speed.** The speed button in `BroadcastControls` toggles FAST and DETAILED (default
  `fast`, `game/lib/gamePlay/engineState.ts`) and sends `live_speed_changed`.
- **Keyboard.** `game/hooks/useGameKeyboardShortcuts/gameKeyDownHandler.ts` listens on `window`:
  ESC toggles the pause modal, Space plays or pauses, F goes full screen, digits pick a 4th-down
  option.
- **The old tutorial.** `game/lib/onboarding.tsx` (`OnboardingProvider`, mounted in
  `game/components/gameShell/gameShell.tsx`) always marks the tutorial completed, writes
  `onboarding_completed` to `localStorage` for a guest, and its `startTutorial`, `stopTutorial`
  and `goToStep` only log "Tutorial is disabled". Its `resetTutorial` calls the Server Action
  `game/server/actions/me/resetTutorial.ts`, which clears `user_settings.tutorial_progress`.
- **Old components, mounted nowhere.** In `game/components/onboarding/`: `tutorialOverlay.tsx`
  (535 lines; spotlight by `querySelector`, card with Previous, Skip, Next and Finish, focus
  trap, ESC skips, arrows move; centres the card when the target is missing; does not scroll the
  target into view), `tutorialTooltip.tsx` (459 lines, the same positioning again),
  `welcomeModal.tsx` (130 lines, start or skip, "don't show again"), `helpMenu.tsx` (223 lines,
  Quick Start Guide and Replay Tutorial). Each has a test. `game/lib/tutorial/tutorialContent.ts`
  (545 lines) holds English topics for the franchise, roster and other screens; only the
  `data-tutorial-target` attributes on `franchiseScreen.tsx`, `rosterScreen.tsx`,
  `rosterSummary.tsx` and `playerTable.tsx` point to it.
- **Profile.** `game/screens/profileScreen/profileScreen.tsx` has a "Tutorial" section with
  "Replay Tutorial" that resets the old tutorial, goes to the Central and starts nothing.
- **Help.** `app/play/help/page.tsx` renders `HelpScreen` (`game/screens/helpScreen/helpScreen.tsx`,
  title "Help & Quick Start Guide"), which shows `QuickStartGuide` (557 lines, English). No link in
  the game leads there: the only one is in the unmounted `HelpMenu`. The account menu
  (`game/components/gameShell/components/gameHeader/components/accountMenu/accountMenu.tsx`) has
  Profile, What's new and Sign Out, each sending `feature_used`.
- **Where the state can live.** `user_settings` (`packages/database/src/schema/users.ts`) already
  has `has_completed_tutorial`, `tutorial_progress` and `last_tutorial_step`, but a row exists only
  after the player saves settings (`game/server/actions/me/updateSettings.ts` upserts it). `users`
  has a row for every account and already keeps one-time marks such as `signup_counted_at`.
  Either way a migration is needed (constitution V).
- **Server Actions.** `playerAction` (`game/server/actions/playerAction.ts`) refreshes the page
  after a change unless `refreshes: false`.
- **The events.** RED-130 defined `tutorial_shown` (`tutorial`), `tutorial_step_completed`
  (`tutorial`, `step`, `step_number`, `steps_total`) and `tutorial_skipped` (`tutorial`, `step`,
  `step_number`) as browser events in `lib/analytics/tutorialEventProperties.ts` and
  `eventCatalog.ts`, each with the `offDashboard` reason `TUTORIAL_OFF_DASHBOARD` naming RED-129.
  `lib/analytics/tutorialEvents.test.ts` asserts that nothing sends or charts them yet.
- **The dashboards.** `lib/analytics/dashboards/retentionFunnelDashboard.ts` ("Redzone · Funil de
  retenção") already charts the funnel from visitor to first play and game finished, by source.
  `chartQueries.ts` supports property filters on trend series and funnel steps.
- **Language.** The game is English. The site, the dashboards' names and the Linear issues are
  Portuguese.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A new player learns the live game in four steps (Priority: P1)

A new account opens its first live game. After the coin toss and the kickoff, the game holds and a
short trail appears, in Portuguese. Each step lights one real element and says one thing: the
snap (PLAY/PAUSE), the play (the caption under the field), the 4th down (the down and distance on
the scoreboard) and the speed (FAST/DETAILED). The player moves on with "Próximo". On the last
step, "Jogar" closes the trail and the game runs on.

**Why this priority**: the retention diagnosis found the loss inside the first game, and nothing
explains that game today. This is the reason for the issue.

**Independent Test**: a screen test renders the live game for an account whose trail is due, lets
the kickoff end, and checks that step 1 appears over the PLAY/PAUSE button, that no snap is asked
for while the trail is open, that Próximo walks the four steps, and that Jogar closes it, stores
the trail as done and lets the game run.

**Acceptance Scenarios**:

1. **Given** a new account and its first live game, **When** the kickoff ends, **Then** the game
   holds before the first snap and step 1 of 4 appears, lighting the PLAY/PAUSE button.
2. **Given** step 1, **When** the player taps Próximo three times, **Then** steps 2, 3 and 4 light
   the play caption, the down and distance and the speed button, in that order.
3. **Given** step 4, **When** the player taps Jogar, **Then** the trail closes, the game runs the
   first snap on its own, and the account's trail is stored as done on the server.
4. **Given** the trail is on screen, **When** the player presses Space, F or a digit, **Then** the
   game does not react; ESC acts as Pular.
5. **Given** a phone 360 to 430 pixels wide, **When** each step shows, **Then** the lit element is
   scrolled into view and the whole step card, with Pular, fits on the screen.

---

### User Story 2 - The player can skip at any moment, and the game never waits (Priority: P1)

On any step, "Pular" closes the trail at once and the game runs on. Skipping counts as done: the
trail does not come back.

**Why this priority**: the issue's acceptance says skipping never blocks the game, on the phone
too. A tutorial that traps the player would lose more players than it keeps.

**Independent Test**: a screen test opens the trail, taps Pular on step 2, and checks that the
overlay is gone, the game asks for the next snap and the trail is stored as done. A second test
makes the save fail and checks that the game still runs.

**Acceptance Scenarios**:

1. **Given** step 2 on screen, **When** the player taps Pular, **Then** the trail closes, the game
   runs on, and the account's trail is stored as done.
2. **Given** saving the done state fails, **When** the player taps Pular or Jogar, **Then** the
   trail still closes and the game still runs; nothing on screen reports the failure.
3. **Given** a step whose element is not on the screen, **When** the step shows, **Then** its card
   appears in the middle of the screen with Próximo and Pular, and the trail goes on.

---

### User Story 3 - The trail shows once per account (Priority: P1)

Once the account finished or skipped the trail, no later live game shows it, on any browser or
device.

**Why this priority**: the issue's first acceptance criterion. Showing it twice is the risk the
issue names: "tutorial longo demais afasta mais".

**Independent Test**: a screen test renders the live game for an account whose trail is done and
checks that no step appears and the first snap runs. A server test checks that the done state is
read from the account, not the browser.

**Acceptance Scenarios**:

1. **Given** an account that finished the trail in its first game, **When** it opens its second
   live game, **Then** no trail appears and the game runs as today.
2. **Given** an account that skipped the trail, **When** it opens a live game on another device,
   **Then** no trail appears.
3. **Given** an account that left during step 2 of its first game, **When** it opens a live game
   again, **Then** the trail starts again from step 1.
4. **Given** an account that existed before this release, **When** it opens a live game, **Then**
   no trail appears.
5. **Given** a watched game, a game opened already finished, or a game simulated at once from the
   Central, **When** it opens or runs, **Then** no trail appears and its state does not change.

---

### User Story 4 - The player can see the trail again from Help (Priority: P2)

The header's account menu has "Help". The Help screen has a card "Primeira partida guiada" with
"Rever". After Rever, the card says the trail appears in the next live game, and it does.

**Why this priority**: the issue asks for "Rever" in Help. It helps a player who skipped too fast,
but it is not where players are lost.

**Independent Test**: a screen test opens the account menu, follows Help, taps Rever, and checks
the confirmation line and that the trail state was set back to due, as a replay.

**Acceptance Scenarios**:

1. **Given** any game screen, **When** the player opens the account menu, **Then** it lists "Help",
   which opens the Help screen.
2. **Given** the Help screen, **When** the player taps Rever, **Then** the card shows "Pronto. As
   dicas aparecem no seu próximo jogo ao vivo." and the account's trail is due again.
3. **Given** a Rever, **When** the player opens a live game, **Then** the trail appears as in User
   Story 1 and its events carry `replay: true`.
4. **Given** Rever fails on the server, **When** the answer comes back, **Then** the card says it
   did not work and Rever can be tapped again.

---

### User Story 5 - The owner sees whether the trail is seen, finished or skipped (Priority: P2)

The owner opens the retention funnel dashboard and sees how many first-time trails were shown, how
far players went, where they skipped, and how many of them finished that game.

**Why this priority**: constitution VI, and the issue asks to measure before and after with a
small sample.

**Independent Test**: the catalog and chart tests pass with the three events charted and their
`offDashboard` reasons removed; browser tests with a mocked `trackEvent` check the exact events
and properties sent in User Stories 1 to 4.

**Acceptance Scenarios**:

1. **Given** a trail shown and finished, **When** the events are read, **Then** there is one
   `tutorial_shown` and four `tutorial_step_completed` with `step_number` 1 to 4 and
   `steps_total: 4`, all with `tutorial: 'first_game'` and `replay: false`.
2. **Given** a trail skipped on step 3, **When** the events are read, **Then** there is one
   `tutorial_shown`, two `tutorial_step_completed` and one `tutorial_skipped` with `step_number: 3`.
3. **Given** the declared dashboards, **When** `catalogCoverage.test.ts` runs, **Then** it passes
   and the three events are on charts.

---

### Edge Cases

- The kickoff ends while the tab is hidden: the trail waits on screen; the game does not run under
  it.
- A 4th-down prompt or the pause modal never opens while the trail is on screen, because no snap
  runs under it.
- The player opens the first live game in two tabs: both may show the trail; the first to finish
  or skip stores it as done, and the other still closes normally.
- The trail covers the screen, so "Sim to end" and the header cannot be tapped under it. The
  browser's back button still leaves the page; the trail then stays due (FR-011).
- The account restarts its career or loses its job: the trail state is the account's, not the
  career's, so nothing changes.
- An admin sees the trail like any account; the charts filter admins and test accounts out.
- `prefers-reduced-motion`: the highlight moves and pulses with no animation.
- Screen readers: the step card is a dialog with its title and text, its buttons are reachable by
  keyboard, and focus returns to the game when it closes.
- The PostHog key is missing (local stack, tests): no event is sent and the trail works the same.

## Requirements _(mandatory)_

### Functional Requirements

**When the trail shows**

- **FR-001**: The live game screen MUST know, from the server when the page loads, whether the
  account's trail is due, and whether it is due as a replay. The browser MUST NOT keep or read
  this state.
- **FR-002**: The trail MUST show only on the live game of the player's own team
  (`/play/game/<id>`), only while the account's trail is due, and only once the game is in play:
  after the kickoff of a new game, or at once on a game reopened in the middle. It MUST NOT show
  on a watched game, on a game opened already finished, or anywhere else.
- **FR-003**: While the trail is on screen, the game MUST NOT run a snap. When the trail ends or
  is skipped, the game MUST run on by itself if it was running; a game reopened paused stays
  paused.
- **FR-004**: While the trail is on screen, the game's keyboard shortcuts (Space, F, digits) MUST
  NOT act. ESC MUST act as Pular.

**The steps**

- **FR-005**: The trail MUST have exactly four steps, in this order, each lighting its element on
  the live game screen. Draft copy, final on the artboards:
  1. `snap`, the PLAY/PAUSE button. "O snap" · "Cada jogada começa no snap. O jogo anda sozinho,
     um snap depois do outro. Toque em PAUSE para parar entre as jogadas e em PLAY para seguir."
  2. `play_call`, the play caption under the field. "A jogada" · "Sua comissão técnica chama as
     jogadas. Aqui aparece cada jogada chamada e o que aconteceu nela."
  3. `fourth_down`, the down and distance on the scoreboard. "O 4th down" · "Aqui ficam a descida e
     as jardas que faltam. No 4th down do seu time, o jogo para e você decide: tentar, punt ou
     field goal."
  4. `speed`, the speed button. "A velocidade" · "FAST mostra as jogadas depressa. DETAILED mostra
     cada uma com calma. Toque para trocar quando quiser."
- **FR-006**: Each step card MUST show the step's place ("1 de 4"), its title and text, "Pular",
  "Voltar" from step 2 on, and "Próximo", which reads "Jogar" on step 4. All of the trail's text
  MUST be Portuguese.
- **FR-007**: Each step MUST dim the rest of the screen, outline its element, and scroll it into
  view. When the element is missing, the card MUST show in the middle of the screen and the trail
  MUST go on.
- **FR-008**: On a phone 360 to 430 pixels wide, the step card MUST fit inside the screen and Pular
  MUST be visible and tappable on every step.

**Done, skipped and stored**

- **FR-009**: Jogar on step 4, or Pular on any step, MUST close the trail at once and store the
  account's trail as done on the server. The game MUST NOT wait for that answer.
- **FR-010**: If storing fails, the trail MUST still close and the game MUST still run; no error
  is shown. The trail may then show again in a later game.
- **FR-011**: Leaving the page before Jogar or Pular MUST leave the trail due, so the next live
  game shows it again from step 1.
- **FR-012**: The trail state MUST live on the server, with the account, through a new migration.
  Every account that exists when the migration runs MUST be stored as done. New accounts start
  due.

**Help and "Rever"**

- **FR-013**: The header's account menu MUST gain a "Help" item that opens `/play/help` and sends
  `feature_used` with a new feature, `header.help_link`.
- **FR-014**: The Help screen MUST gain a card above the Quick Start Guide: "Primeira partida
  guiada" · "Quatro dicas rápidas no começo de um jogo ao vivo: o snap, a jogada, o 4th down e a
  velocidade." with a "Rever" button.
- **FR-015**: Rever MUST set the account's trail back to due, as a replay, and then show "Pronto.
  As dicas aparecem no seu próximo jogo ao vivo." It MUST send `feature_used` with a new feature,
  `help.guided_game_replay`. A failure MUST show "Não deu certo. Tente de novo." and keep Rever
  usable.

**Old code**

- **FR-016**: Only one tutorial overlay MUST remain. The plan either reuses `TutorialOverlay`'s
  behaviour (dim layer, outline, focus trap, centred fallback) in files within the style guide's
  limits, or replaces it.
- **FR-017**: `WelcomeModal`, `TutorialTooltip` (unless the reused overlay needs it), `HelpMenu`,
  their tests, the old topics in `tutorialContent.ts`, and the `data-tutorial-target` attributes
  that only fed them MUST be removed.
- **FR-018**: `OnboardingProvider`'s disabled tutorial (always completed, `localStorage`
  `onboarding_completed`, the `startTutorial`, `stopTutorial` and `goToStep` stubs) and the
  Profile screen's "Tutorial" section with "Replay Tutorial" MUST be removed, with the
  `resetTutorial` Server Action and its test. The `user_settings` tutorial columns are no longer
  read or written; dropping them is a later release (constitution V).
- **FR-019**: The Quick Start Guide, the rest of Help and the rest of the live game MUST NOT
  change.

**Analytics**

- **FR-020**: The trail MUST send, through `trackEvent`: `tutorial_shown` when step 1 appears;
  `tutorial_step_completed` on each Próximo and on Jogar; `tutorial_skipped` on Pular or ESC. The
  tutorial id MUST be `first_game`, `step` the step's id from FR-005, `step_number` 1 to 4,
  `steps_total` 4. Voltar sends nothing. A step completed again after Voltar MUST NOT send a
  second `tutorial_step_completed` for the same step in the same showing.
- **FR-021**: The three events MUST gain `replay: boolean`, true when the trail is due because of
  Rever. No other property changes.
- **FR-022**: The `offDashboard` reasons of the three events MUST be removed, and
  `tutorialEvents.test.ts` MUST assert that they are sent and charted instead.
- **FR-023**: The retention funnel dashboard MUST gain three charts: the steps funnel
  (`tutorial_shown` then `tutorial_step_completed` for each step, filtered by the step's id, `snap`
  to `speed`, which maps one to one to `step_number` 1 to 4, all with `replay` false, within one
  day); the skips by step (`tutorial_skipped`, `replay` false, broken down by
  `step`); and from trail to game (`tutorial_shown` with `replay` false, then `game_finished`,
  within one day). `catalogCoverage.test.ts` MUST pass.

**Tests**

- **FR-024**: Screen tests MUST cover: the trail shows on a due account's first live game after the
  kickoff, with no snap under it; Pular closes it and the game runs; a done account sees no
  trail (no repeat); Jogar after four steps; a failed save still runs the game; Rever in Help. A
  server test MUST cover storing done, Rever, and the migration marking existing accounts done.
  Each test MUST fail without its change (constitution II).

### Key Entities

- **Guided first game (the trail)**: four fixed steps with an id, a Portuguese title and text, and
  the element each one lights.
- **Account's trail state**: kept on the server with the account. Due (never finished or skipped),
  due as a replay (after Rever), or done (finished or skipped). Existing accounts start done; new
  accounts start due.
- **Showing**: one appearance of the trail in one live game, from step 1 until Jogar, Pular or
  leaving the page.

## Measurement _(mandatory)_

- **Events** (browser, through `trackEvent`, defined by RED-130 in `tutorialEventProperties.ts`
  and `eventCatalog.ts`):
  - `tutorial_shown`: `tutorial`, `replay`.
  - `tutorial_step_completed`: `tutorial`, `step`, `step_number`, `steps_total`, `replay`.
  - `tutorial_skipped`: `tutorial`, `step`, `step_number`, `replay`.
- **Features** (`featureCatalog.ts`, counted by `feature_used`): `header.help_link`,
  `help.guided_game_replay`.
- **Dashboards**: three new charts on "Redzone · Funil de retenção"
  (`lib/analytics/dashboards/retentionFunnelDashboard.ts`), named in Portuguese like the rest:
  "Primeira partida guiada: até onde vão" (the steps funnel), "Onde pulam a trilha" (skips by
  step), and "Da trilha ao jogo terminado" (shown, then game finished). The two `feature_used`
  features appear in the engagement dashboard's existing feature chart.
- **Reading the effect**: the existing funnel's step from first play to game finished, compared for
  accounts created in the weeks before and after the merge. With a handful of accounts a week,
  the owner reads it as a direction, not a proof, as the issue warns.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`, since the merge changes the
  analytics.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In screen tests, a due account sees the trail in its first live game, and the same
  account, once done, sees it in 0 later games.
- **SC-002**: In screen tests, after Pular or Jogar the game asks for its next snap with no other
  input, on every step, including when the save fails.
- **SC-003**: At 360 pixels wide, every step's card and its Pular button are fully on screen
  (checked in the running app at `localhost:3000/play` and against the phone artboards).
- **SC-004**: The trail has at most 4 steps, and a player who reads them all reaches the first
  snap in under one minute.
- **SC-005**: Every trail shown sends exactly one `tutorial_shown`, and ends with either four
  `tutorial_step_completed` or one `tutorial_skipped`, or with a page leave.
- **SC-006**: `catalogCoverage.test.ts` passes, and after `/sync-dashboards` the three new charts
  answer in Redzone's PostHog.
- **SC-007**: Within four weeks of the merge, the owner can read in PostHog how many new accounts
  saw the trail, where they skipped, and how many finished that first game.

## Assumptions

- **Player notes**: the trail is a player-visible feature, so the spec carries no
  `Player notes: none` line.
- **Home highlight**: none in the header, on purpose. Proposal for the owner, in Portuguese:
  `**Home highlight**: Primeira partida guiada — Quatro dicas rápidas no seu primeiro jogo: o
snap, a jogada, o 4th down e a velocidade.`
- **Mixed language.** The trail and the Help card are Portuguese inside an English game. The issue
  asks for it; the owner accepts the mix until the game is translated.
- **The play call is the staff's.** Step 2 describes how the game works today. If the owner wants
  players to call plays, that is another issue.
- **No engine change.** Shorter quarters stay out until the measurement shows duration is the
  problem.
- **RED-130 is merged** (`81a11366`), so the three events, the funnel dashboard and `play_called`
  exist on `main`.
- **RED-128** is not touched: the trail does not start on the Central.
