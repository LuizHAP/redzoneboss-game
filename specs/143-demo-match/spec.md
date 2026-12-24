# Feature Specification: Playable Demo Match With No Sign-up (1 Quarter Against the AI)

**Linear**: RED-143 (https://linear.app/redzonegame/issue/RED-143/partida-demo-jogavel-sem-cadastro-1-quarto-contra-a-ia)

**Feature Branch**: `lpansarini/red-143-partida-demo-jogavel-sem-cadastro-1`

**Created**: 2026-12-04

**Status**: Draft (clarified unattended on 2026-12-04; the owner confirms the decisions below)

**Input**: User description: "RED-143: Partida demo jogável sem cadastro (1 quarto contra a IA). A public page, for example `/demo`, where a person with no account plays one quarter (about 5 minutes) between two fixed teams against the AI, with a random seed, the live game's decisions (4th down), nothing saved. At the end, 'Criar conta para continuar' with a clear sign-up button leading to the guided first game (RED-129). Portuguese text. Funnel events `demo_started`, `demo_finished`, `demo_signup_clicked`. Works at 360 px and on desktop. Protection against cost abuse, since the page is public. The live screen reads views built by the server with a game id in the database, so it needs an adapter."

## Original Issue

**RED-143: Partida demo jogável sem cadastro (1 quarto contra a IA)**

Project: Modo Carreira · Labels: Feature · Milestone: none · no comments.

> ## Problema
>
> Hoje não existe nada jogável sem cadastro: `/play` sem sessão manda para o login, e `/demo`, `/quick` e `/try` dão 404. Quem chega por convite, clipe ou post precisa criar conta antes de ver o jogo. Isso trava a aquisição e impede divulgar em [itch.io](http://itch.io), Show HN e Product Hunt, que exigem algo testável na hora.
>
> ## Proposta (opção B, recomendada pelo CTO)
>
> Demo efêmera, sem banco e sem login:
>
> - 1 quarto (\~5 min) entre dois times fixos, contra a IA, com semente aleatória.
> - Chamada de jogadas e decisões de 4th down.
> - Nada é salvo.
> - No fim: "Criar conta para continuar", com botão claro de cadastro.
> - Texto em português (e inglês se o idioma já estiver disponível).
> - Página pública, por exemplo `/demo`.
>
> O motor (`packages/engine`) não depende de banco. A tela ao vivo hoje lê visões montadas pelo servidor com id de jogo no banco, então precisa de um adaptador.
>
> ## Critérios de aceite
>
> - Uma pessoa sem conta abre a URL da demo e joga um quarto completo sem login.
> - A demo não grava nada no banco e não cria carreira.
> - Ao terminar, aparece o convite de cadastro, e a conta nova segue para a primeira partida guiada (RED-129).
> - Eventos de funil: `demo_started`, `demo_finished`, `demo_signup_clicked` (catálogo da RED-130).
> - Funciona no celular (360 px) e no desktop.
> - Proteção contra abuso de custo (limite por IP ou cache), já que a demo é pública.
>
> ## Esforço e ordem
>
> M, 1,5 a 2,5 semanas (estimativa do CTO). A parte mais incerta é o quanto a tela ao vivo está acoplada ao banco.
>
> Fazer depois de RED-130, RED-129 e RED-131, que tratam de por que quem entra não termina a primeira partida.
>
> ## Alternativa
>
> Opção A: convidado com login anônimo do Supabase (hoje desligado em produção) criando uma carreira real descartável. P–M, 4–7 dias e reaproveita a interface, mas custa mais em banco e abuso (precisa de CAPTCHA e limpeza). Reavaliar se a RED-131 mostrar que a carreira é barata.
>
> ## Não verificado
>
> Acoplamento da interface ao vivo com o banco, configuração do login anônimo no painel do Supabase e custo real por carreira.

## Clarifications

### Session 2026-12-04 (decided unattended, owner to confirm)

The owner asked for the recommended option at every decision. Each answer below was settled that
way. The owner confirms or changes each one before `/speckit-plan`. Each line names the
alternative not taken.

- Q: How does a demo run with no database and no engine in the browser? → A: Option B, as the
  issue recommends. Each snap runs in a stateless server step: the browser sends the game's
  situation, the server plays one snap with the private engine and sends back the play and the new
  situation. The visitor's browser holds the state between snaps. Nothing is written to the
  database. Not taken: the engine in the browser (the engine is a private package and must not
  ship to the browser); a game kept in server memory (the site runs on Vercel, where instances do
  not share memory); option A, the anonymous Supabase login with a throwaway career (costs
  database rows and needs CAPTCHA and cleanup, as the issue says).
- Q: Which two teams? → A: Two fixed teams with the game's own data and the real rosters as the
  game has them: the visitor coaches Kansas City at home against Philadelphia (AI). The two
  teams' data is frozen into a file in the repository by a tools command, so a request reads no
  database. The seed is random for each demo. Not taken: a team picker (adds a screen before the
  first snap); reading the teams from the database on each request (costs a query for each snap).
- Q: What does "chamada de jogadas" mean in the demo? → A: The decisions the live game offers
  today: the 4th-down decision, "coach decides", speed, pause and sim to end. The live screen has
  no run or pass picker; the client sends only `auto`, `punt` and `field_goal`
  (`executePlayAsync.ts`). Not taken: a new play-calling screen, which would be a feature of its
  own.
- Q: How long is a demo, and what is at the end? → A: One quarter. The demo ends when the first
  quarter's clock runs out. The final shows the score and the invite "Criar conta para continuar"
  with a button to `/play/signup?utm_source=demo`. The new account's first live game is guided by
  RED-129 with no change. There is no guided trail inside the demo. Not taken: a full game or two
  quarters (the issue says one quarter, about 5 minutes); showing the guided trail in the demo
  (the account's first game does it, and a trail in a 5-minute demo is too long).
- Q: Which language? → A: The demo's own text (the demo label, the invite, the closed and limit
  messages) is in Portuguese. The live screen's existing text stays as it is, in English ("Game
  Paused", "Make your decision", "FINAL"). Translating it is other issues' work (RED-145 covers
  the ESC menu). Not taken: translating the live screen here, which would touch every live
  component and its tests.
- Q: Who may open the demo? → A: Behind a new feature flag `demo`, off by default as `game` is,
  added by a migration and switched in `/admin/flags`. While it is off, `/demo` answers not-found
  to everyone but admins. It does not depend on the `game` flag. Not taken: no flag (a page this
  public needs a way to close it fast if the cost surprises); reusing the `game` flag (the demo
  must be open while the game is closed, and the other way round).
- Q: How is cost abuse stopped? → A: A per-IP limit on starting demos (10 an hour) and a per-IP
  budget of snaps, plus a cap on snaps per demo. Over a limit the visitor sees a Portuguese
  message to try later. Nothing touches the database, so the cost is CPU only. Not taken: CAPTCHA
  (it reduces conversion on the page that exists to convert, and the cost is CPU only); a counter
  in the database (the demo must write nothing); a signed game state (a forged state only changes
  the forger's own demo, and the IP budget bounds the cost).
- Q: Is the demo linked from the site's home? → A: No, in this issue. The address is shared
  directly (itch.io, Show HN, Product Hunt). A home link is a follow-up. Not taken: a button on
  the home, which needs its own artboard and copy.
- Q: How is it measured? → A: Three browser events, `demo_started`, `demo_finished` and
  `demo_signup_clicked`, in the event catalog and charted as a demo funnel in the retention
  funnel dashboard. The live screen's own events (`fourth_down_decision`, `live_*`,
  `feature_used`) are not sent from the demo, so the game's metrics stay about real games. Not
  taken: sending them with a `demo` property (every existing chart would then have to filter it).
- Q: Which screens? → A: 360 px and desktop, on the same responsive live screen. No separate
  mobile layout. Not taken: a mobile-only demo screen.

### Session 2026-12-05 (owner: "pode fazer o merge e continue")

- The owner was told that the canvas could not be reached and that the plan waits for the
  artboards, and answered to continue. → The plan goes ahead with the live screen as it renders
  today as the reference for everything the demo reuses. The demo's own pieces (the demo label, the
  end-of-quarter invite, the limit message) follow the live screen's existing components and
  tokens. The four artboards below are drawn when the canvas is reachable, before the browser
  check, and any difference they bring is a change to the build.

- The plan found that the live screen opens the next quarter whenever the clock reaches 0 before
  the fourth (`executePlayAsync.ts`), so a finished demo would show "Q2 15:00". → FR-012 allows
  one guard there: a game already over does not open the next quarter. Alternative not taken:
  ending the demo on the server one snap early, which would cut the last play of the quarter.
- The plan asked whether a public page with no login may show the real players' names, since
  specs 057 and 133 keep real marks out of the site. → The demo shows the same players the game
  shows to anyone who signs up (open sign-up since RED-131), with city-only team names, a made-up
  stadium and no logos, as the plan has it. Alternative not taken: generated names, as
  `yarn db:demo-league` does for the site's print. The owner confirmed the real names on 2026-12-10.

## Design source

Required, and not drawn yet. The demo is a new public page that reuses the live screen and adds a
demo label and the end-of-demo invite. The artboards go on the "Redzone Boss Admin" canvas
(https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), and the plan waits for them. The canvas could
not be reached from the session that wrote this spec (the artifacts server answered not found for
this account), so none of them has been drawn or checked.

**Pending**: these artboards are to be drawn on the "Carreira" page:

1. **Demo · partida ao vivo (RED-143)**: the live game inside the demo page, with the demo label
   and the page's header.
2. **Demo · fim do quarto e convite (RED-143)**: the final with the score and "Criar conta para
   continuar", plus the secondary "Jogar de novo".
3. **Demo · celular, tema claro (RED-143)**: the live game and the final at 360 px, light theme.
4. **Demo · limite atingido (RED-143)**: the message for the per-IP limit, and the closed page
   (flag off) that non-admins see.

The build follows the boards. The copy below is a draft until they fix it.

## Findings in the code

What the spec builds on, read on 2026-12-04 in the worktree, all paths under `packages/website/`
unless named otherwise:

- **The live screen.** `app/play/game/[gameId]/page.tsx` requires a signed-in team player, loads
  `getGamePage` (`game/server/data/games/getGamePage.ts`) and renders `LiveGameScreen`
  (`game/screens/liveGameScreen/liveGameScreen.tsx`), which renders `LiveGameBroadcast`
  (`game/components/liveGameUi/liveGameBroadcast.tsx`). It takes a `GamePage`
  (`game/server/data/games/types.ts`): `homeTeam` and `awayTeam` (`TeamInfo`), `stadium`,
  `userTeamId`, `initialization` (`GameInitialization`) and `guidedGame`. A fresh game is
  `{ weekGames: [], currentWeek: 1, finishedGame: null, liveGame: null }` (the `freshGame`
  fixture in `game/__tests__/mocks/gameActions.ts`). Nothing in `liveGameUi/`, the live hooks or
  `game/lib/gamePlay/` reads `useAuth`, `useFranchise` or `useCareer`; only
  `useLiveGameBroadcast.ts` uses `useRouter`. So the screen does not need the game shell's
  providers.
- **Only four client files reach the server.** `openingKickoff.ts` (action `kickoff`),
  `requestSnap.ts` (`playSnap`), `finishLiveGame.ts` (`finishGame`) and `readLiveGame.ts`
  (`readLiveState`), all in `game/lib/gamePlay/`. `requestSnap.ts` and `readLiveGame.ts` already
  switch by game id for a watched game (`watchedGames.ts`: `watchGame`, `isWatched`). A demo can
  use the same pattern. Everything else (`useGameEngine`, `executePlayAsync`, the 4th-down
  prompt, highlights, replays) is client logic.
- **The live screen's own server writes.** `useGuidedFirstGame.ts` calls `finishGuidedGame`; with
  `guidedGame: 'done'` it stays closed. `usePostGameAdvance.ts` advances the week on the final's
  button; `LiveGameBroadcast` has a `spectator` prop (`{ onLeave, leaveLabel }`) that replaces
  that button, which is the hook for the invite.
- **The server's snap.** `playSnap` (`game/server/actions/games/playSnap.ts`) goes through
  `playerAction` (`game/server/actions/playerAction.ts`: the `game` flag and a signed-in player),
  then `BackgroundGameSimulationFacade.executeLivePlay`
  (`packages/league/src/services/backgroundGameSimulation/backgroundGameSimulationFacade.ts`)
  through `runLiveChange`. That method loads the game and its saved rosters from the database,
  locks the game row, applies the saved situation, seeds the engine with `seedForChange`, plays
  the snap with `worker.sink` set (every write goes to an in-memory buffer), flushes the buffer
  and saves the new situation in `live_games`.
- **What already serialises.** `toSituation` and `applySituation`
  (`liveGameStore/situation.ts`, parsed by `situationSchema.ts`) turn the worker's state into JSON
  and back; `rostersOf` and `applyRosters` (`liveGameStore/liveRosters.ts`) do the same for the
  rosters. `seedForChange` seeds each snap from the game id, the snap number and a variation, so
  a snap needs no state beyond the situation and the snap number. `DEFAULT_CALIBRATION`
  (`@endzone/shared/constants/defaultCalibration`) is the calibration a demo can use with no
  read. The sink's `complete` write is where `finalizeGame` runs; a demo drops the sink and never
  flushes it.
- **Database handle needed by the facade.** `playLivePlay` throws "Database not available" with
  no handle, and `executeExtraPoint` returns early with none (`backgroundGameSimulationFacade.ts`
  lines 395 and 1208), so the tries after a touchdown would be skipped. A demo cannot pass a null
  handle; the plan has to separate the snap from its writes or give the facade an inert handle.
- **One quarter is not a setting.** Quarter length and count are fixed: `createWorker`
  (`workerUtils.ts`) starts at 900 seconds, and the facade moves from quarter 1 to 2 in
  `handleEndOfQuarter` and ends the game only in quarter 4. The demo needs a rule in the league
  package that completes the game when quarter 1's clock reaches 0. The client's game-over comes
  from the server's `isCompleted` (`executePlayAsync.ts`, `finishedGame.ts`).
- **The 4th-down decision.** `executePlayAsync.ts` pauses the game on the player's 4th down and
  raises the prompt; the answer goes to `playSnap` as `tacticalDecision`. `finishGame` plays the
  rest with the server calling every play (`finishInOneChange`, capped by `MAX_PLAYS_TO_FINISH`).
- **The kickoff and the coin toss.** The coin toss and the choices are client-side
  (`useCoinTossCeremony`); `kickoff` asks the server for the opening kickoff to the receiving
  team.
- **The gate.** `proxy.ts` matches `/play`, `/admin` and `/card/:cardId` only. A page at `/demo`
  is outside the login and outside the `game` flag. `app/ranking/layout.tsx` is a public copy of
  the game shell (fonts, PostHog, `RankingHeader`) with no session. Feature flags are rows in
  `feature_flags` (migrations `20261010012318_feature_flags.sql` and
  `20261010012400_game_feature_flag.sql`), switched in `/admin/flags`
  (`app/admin/flags/page.tsx`, `admin/server/actions/setFeatureFlag.ts`, labels in
  `admin/lib/flagLabels.ts`) and read by `lib/gameAvailability.ts`.
- **Rate limiting.** `lib/rateLimit.ts` has `checkRateLimit` and `getClientIdentifier`. It keeps
  counts in memory per server instance, and the site is published to Vercel
  (`scripts/deployWebsite.sh`), so a limit holds per instance only. Spec 131 added no per-IP limit
  to the game on purpose (`specs/131-open-signup-hardening/research.md`, R1); the demo is
  different because it is the only public path that runs the engine.
- **Analytics.** `trackEvent` (`lib/analytics/trackEvent.ts`) works for an anonymous visitor
  (PostHog merges the anonymous id when the person signs in, spec 130). `captureServerEvent`
  needs a signed-in person, so the demo's events are browser events. Events are typed in
  `lib/analytics/eventProperties.ts` (`BrowserEventProperties`), described in `eventCatalog.ts`
  and charted in `lib/analytics/dashboards/` (`catalogCoverage.test.ts` fails for an event on no
  chart). The live screen sends `live_paused`, `live_speed_changed`, `fourth_down_decision`,
  `live_coach_decides_toggled` and `feature_used` straight from `useGameEngine.ts` (lines 683,
  732, 755 and 914), `useSketchReplay.ts`, `pauseModal.tsx`, `playerStatsPanel.tsx` and
  `fieldPlayers.tsx`. The retention funnel dashboard is
  `lib/analytics/dashboards/retentionFunnelDashboard.ts`.
- **The play session.** `usePlaySessionTracker` runs inside `GameShell`
  (`game/components/gameShell/gameShell.tsx`), so a page outside the shell sends no
  `session_ended`. `requestSnap.ts`, `openingKickoff.ts` and `finishLiveGame.ts` still call
  `notePlayActivity`, `noteGameStarted` and `noteGameFinished`; the demo's adapter must not feed
  them.
- **Sign-up and the guided game.** `/play/signup` (`gamePaths.signup`) is open while the `game`
  flag is on. `users.guided_game` defaults to `due` (`GUIDED_GAME_STATES` in
  `packages/database/src/schema/users.ts`), so every new account's first live game is guided,
  with no change here. `lib/campaign/readCampaign.ts` reads `utm_source`; the account-origin
  cookie is off (`ACCOUNT_ORIGIN_ENABLED = false`), so the source reaches PostHog through the
  sign-up page's own URL.
- **The teams.** Team names are city-only (`packages/shared/src/constants/cityOnlyTeams.ts`:
  `team-kc` Kansas City, `team-phi` Philadelphia). Rosters are the real ones from migrations.
  `packages/tools/src/` holds the repository's tools (`yarn db:*`).
- **Language.** The live screen is English today. The site, the dashboards and the account
  screens (spec 131) are Portuguese.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Anyone plays a full quarter with no account (Priority: P1)

A visitor opens the demo address from a post or a clip. No login, no team choice. The page shows
the live game between Kansas City (the visitor's team, at home) and Philadelphia. The visitor
watches the coin toss and the kickoff, then the plays run. On their own team's 4th down the game
stops and the visitor chooses to go for it, punt or kick a field goal. They can pause, change the
speed, turn "coach decides" on, or sim to the end. The quarter ends when its clock runs out.

**Why this priority**: this is the reason for the issue. Nothing in the game can be tried today
without an account, and itch.io, Show HN and Product Hunt want something testable at once.

**Independent Test**: a screen test renders the demo page with the demo's server steps mocked at
the four client files, plays kickoff, a few snaps and the quarter's end, and checks that no login,
no franchise and no career is asked for. A server test runs a whole demo quarter through the
stateless step on the in-memory test database and checks that it ends on the quarter's clock.

**Acceptance Scenarios**:

1. **Given** a visitor with no session, **When** they open `/demo` while the flag is on, **Then**
   the live game of the two fixed teams opens with the demo label, and nothing asks for an
   account.
2. **Given** the coin toss and kickoff are over, **When** the game runs, **Then** each snap is
   played by the server from the situation the browser holds, and the plays show as in the live
   game.
3. **Given** the visitor's team faces a 4th down, **When** the snap is due, **Then** the game
   stops with the go for it, punt and field goal choices, and the choice made is the play run.
4. **Given** the visitor taps "sim to end", **When** the server answers, **Then** the rest of the
   quarter is played in one request and the final shows.
5. **Given** the first quarter's clock reaches 0:00, **When** the last play is shown, **Then** the
   demo is over, the second quarter never starts, and the final shows the score.
6. **Given** a demo in progress, **When** the visitor reloads the page, **Then** a new demo
   starts, as nothing was saved.
7. **Given** a phone 360 pixels wide, **When** the demo plays, **Then** the live game and the
   final are fully usable with no sideways scroll.

---

### User Story 2 - The demo ends with an invite to sign up that leads to the guided first game (Priority: P2)

When the quarter ends, the final shows the score and the invite "Criar conta para continuar" with
a clear sign-up button. The button opens `/play/signup?utm_source=demo`. The new account's first
live game is guided by RED-129 like any new account. A secondary "Jogar de novo" starts another
demo.

**Why this priority**: the demo exists to convert. It needs the quarter to work first (story 1),
and the invite is the cheapest step after it.

**Independent Test**: a screen test plays the quarter's end and checks the invite text, that the
button's address is the sign-up with `utm_source=demo`, that the "advance week" button of the real
final is not shown, and that the click sends `demo_signup_clicked`. A server test checks that an
account created after the demo has `guided_game` `due`.

**Acceptance Scenarios**:

1. **Given** the demo is over, **When** the final shows, **Then** it has the score, the Portuguese
   invite "Criar conta para continuar" and a sign-up button, and no "Continue to Next Week".
2. **Given** the final, **When** the visitor taps the sign-up button, **Then** they land on
   `/play/signup?utm_source=demo` and `demo_signup_clicked` is sent.
3. **Given** the visitor signs up and confirms, **When** they open their first live game, **Then**
   the guided first game shows, as for every new account.
4. **Given** the final, **When** the visitor taps "Jogar de novo", **Then** a new demo starts,
   within the limit of story 3.

---

### User Story 3 - A public page cannot run the cost up, and the owner can close it (Priority: P3)

The demo is public and runs the engine for people with no account. A per-IP limit stops a script
from starting many demos, a cap stops one demo from running forever, and a flag lets an admin close
the page at once.

**Why this priority**: it protects the cost, but only matters once story 1 exists. It must ship
with it, since the page is public from the first day the flag is on.

**Independent Test**: a server test starts demos from one address until the limit and checks that
the next one is refused with the Portuguese message and runs no snap; another checks the snap cap
and the IP snap budget; a page test checks the flag off answers not-found to a visitor and shows
the demo to an admin.

**Acceptance Scenarios**:

1. **Given** one address that started 10 demos in the last hour, **When** it starts another,
   **Then** no snap is run and the visitor sees the Portuguese "try later" message.
2. **Given** a demo that reached the cap of snaps, **When** the browser asks for one more, **Then**
   the server refuses it and the demo ends with the message.
3. **Given** the `demo` flag is off, **When** a visitor or a signed-in non-admin opens `/demo`,
   **Then** the not-found page shows; an admin sees the demo.
4. **Given** the flag is turned on in `/admin/flags`, **When** the site's 15-second answer cache
   runs out, **Then** `/demo` opens for everyone.
5. **Given** any demo, **When** it runs from start to end, **Then** no row is written to any
   database table and no career, game or `live_games` row exists for it.

---

### User Story 4 - The owner sees how the demo converts (Priority: P3)

The owner opens the retention funnel dashboard and sees how many visitors open the demo, start it,
finish the quarter, tap the sign-up button and create an account.

**Why this priority**: constitution VI. The demo is an acquisition bet and the owner decides from
this chart.

**Independent Test**: browser tests with a mocked `trackEvent` check the exact events and
properties of stories 1 and 2; the catalog and chart tests pass with the three events charted.

**Acceptance Scenarios**:

1. **Given** the first server step of a demo answered, **When** the events are read, **Then** there
   is one `demo_started`.
2. **Given** a demo that ended, **When** the events are read, **Then** there is one
   `demo_finished` with the score and how it ended, and none of the live game's own events were
   sent.
3. **Given** the declared dashboards, **When** `catalogCoverage.test.ts` runs, **Then** it passes
   and the three events are on a chart.

---

### Edge Cases

- A visitor with a session opens `/demo`: it works the same, and nothing is saved to their
  account. The sign-up invite still shows (the page does not read the session).
- The visitor leaves in the middle: nothing to clean, nothing was saved; only `demo_started`
  was sent.
- The flag is turned off during a demo: the next server step answers closed and the page shows
  the closed message; the screen does not invent plays (constitution IV).
- The server fails or is too slow on a snap: the live game's existing pause with a retry applies
  (`requestSnap.ts` 15-second timeout); the demo makes no play up in the browser.
- The browser sends a situation the server cannot parse: the step is refused with a
  `invalid_input` answer and the demo pauses with the retry; nothing is run.
- A touchdown on the last play of the quarter: its try is played, then the demo ends with no
  kickoff, and the final score counts it. The plan confirms this against `scoreTouchdown`.
- Two tabs: each tab is its own demo with its own state; each counts against the per-IP limit.
- Many visitors behind one address (a school, an office): they share the limit. The message says
  to try again later, so the cost of a false stop is a wait.
- The seed: the demo's game id and seed are random, so two demos differ; a demo is not replayable
  from a link.
- `NEXT_PUBLIC_POSTHOG_KEY` missing (local stack, tests): no event is sent and the demo works the
  same.

## Requirements _(mandatory)_

### Functional Requirements

**The page and its availability**

- **FR-001**: The site MUST have a public page at `/demo` (`app/demo/page.tsx`) that renders the
  live game between Kansas City (the visitor's team, home) and Philadelphia (AI), with no login, no
  franchise and no career. The page MUST NOT read the player's session to decide what it shows.
- **FR-002**: The page MUST use its own layout, a public copy of the game shell like
  `app/ranking/layout.tsx` (fonts, PostHog provider and page view, a header with the wordmark),
  and MUST NOT mount `GameShell`, `AuthProvider` or the play session tracker.
- **FR-003**: A new feature flag `demo` MUST be added by a new migration, off by default, and
  appear in `/admin/flags` with a Portuguese title and description in `admin/lib/flagLabels.ts`.
  While it is off, `/demo` MUST answer not-found to everyone but admins, and the demo's server
  steps MUST answer a closed result. The flag MUST NOT depend on, or change, the `game` flag.
- **FR-004**: The demo MUST NOT be linked from the site's home, the header or the sitemap in this
  issue. The page MUST carry its own title and description in Portuguese for a shared link.

**The demo game**

- **FR-005**: The two teams and their rosters MUST come from a file in the repository, written by
  a tools command from the game's own data (the real rosters as migrations load them, with the
  city-only names of `cityOnlyTeams.ts`), so that no demo request reads the database. The command
  and its output MUST have a test that fails when the file's rosters stop matching the shape
  `rostersOf` writes.
- **FR-006**: Each demo MUST draw a random game id and seed on the server when it starts. A demo
  MUST be one quarter: when quarter 1's clock reaches 0 the game MUST be completed, the second
  quarter MUST NOT start, and the final score MUST be the score at that moment, including a try
  after a touchdown on the last play. A rule in the league package MUST do this; it MUST NOT
  change any other game's quarter count or length.
- **FR-007**: The decisions MUST be those the live game offers today: the 4th-down decision,
  "coach decides", speed, pause, replays and sim to end. The demo MUST NOT add a run or pass
  picker.
- **FR-008**: The visitor MUST coach the home team; the AI MUST call the other team's plays and
  decisions as the live game does.

**The stateless server step**

- **FR-009**: The demo MUST have its own server steps for the opening kickoff, one snap and the
  rest of the quarter, that need no session. Each step MUST take the game's situation from the
  browser (parsed with the existing situation schema), the snap number and, for a snap, the
  player's play call and tactical decision, play the snap with the private engine on the server,
  and answer with the same views the live actions answer plus the new situation. The engine MUST
  NOT ship to the browser.
- **FR-010**: A demo step MUST NOT write to the database: no `plays`, `games`, `live_games`,
  `careers`, `career_players`, stats or season rows. The server MUST NOT read the database for a
  demo either, as the rosters, the calibration (`DEFAULT_CALIBRATION`) and the teams are fixed.
  The plan MUST give the snap a way to run without the facade's database handle (Findings).
- **FR-011**: Each snap MUST be seeded from the demo's seed and the snap number, as
  `seedForChange` does, so a snap answered twice for the same state gives the same play.
- **FR-012**: The client MUST switch the four server calls (`openingKickoff.ts`, `requestSnap.ts`,
  `finishLiveGame.ts`, `readLiveGame.ts`) to the demo's steps for a demo game id, the way
  `watchedGames.ts` switches for a watched one. For a demo, `readLiveGame` MUST answer from the
  state the browser holds. The adapter MUST NOT call `noteGameStarted`, `noteGameFinished` or
  `notePlayActivity`. Nothing else in the live screen's logic MUST change, except the guard that
  keeps a completed game from opening the next quarter (`executePlayAsync.ts`, Clarifications
  2026-12-05).
- **FR-013**: The demo page MUST pass `guidedGame: 'done'` so the guided trail never shows in the
  demo, and MUST pass the live game's own props the way `LiveGameScreen` does, with the invite of
  FR-014 in the place of the "advance week" button.

**The end and the invite**

- **FR-014**: When the demo is over, the final MUST show the score and the invite in Portuguese,
  draft copy final on the artboards: "Criar conta para continuar", with a sign-up button and a
  secondary "Jogar de novo". It MUST NOT show "Continue to Next Week" or call the advance-week
  action.
- **FR-015**: The sign-up button MUST open `/play/signup?utm_source=demo` and send
  `demo_signup_clicked`. "Jogar de novo" MUST start a new demo.
- **FR-016**: The demo's text outside the live screen (the label "Demo · 1 quarto contra a IA",
  the line that nothing is saved, the invite, and the closed and limit messages) MUST be in
  Portuguese. The live screen's existing text MUST NOT change.
- **FR-017**: An account created after the demo MUST get the guided first game as any new account
  (`users.guided_game` `due`). The demo MUST NOT change the guided game's code or state.

**Abuse**

- **FR-018**: The server MUST limit starting demos by address: at most 10 per hour per address,
  using `getClientIdentifier` or the request headers of the Server Action, and MUST also budget
  snaps per address per hour. Over a limit it MUST run nothing and answer a result the screen
  shows as a Portuguese "try later" message. The plan sets the snap budget from the measured length
  of a quarter.
- **FR-019**: The server MUST cap the snaps of one demo, from the snap number in the situation. A
  quarter is about 40 plays, so the cap MUST be well above that (default 120) and below the
  cost of a loop. The "rest of the quarter" step MUST stop at the same cap and at quarter end.
- **FR-020**: A step MUST refuse a situation that does not parse, or whose quarter is not 1, with
  `invalid_input`, and MUST not run an engine for it.
- **FR-021**: The limit's counts MAY stay in memory per instance (`lib/rateLimit.ts`), since the
  demo must write nothing and the limit is a brake on cost, not a guarantee. The spec records that
  this limit resets per Vercel instance (Findings).

**Analytics**

- **FR-022**: The demo MUST send three browser events through `trackEvent`: `demo_started` when
  the first server step of a demo answers; `demo_finished` when the quarter ends, with `home_score`,
  `away_score` and `how` (`played` when the visitor reached the end by snaps, `simulated` when
  they used sim to end); `demo_signup_clicked` on the sign-up button.
- **FR-023**: The demo MUST NOT send the live screen's own events (`live_paused`,
  `live_speed_changed`, `fourth_down_decision`, `live_coach_decides_toggled`,
  `live_play_replayed`, `feature_used`) nor `session_ended`. The plan chooses the mechanism, which
  MUST leave real games' events as they are.
- **FR-024**: The three events MUST be typed in `lib/analytics/eventProperties.ts`, described in
  `eventCatalog.ts`, and charted in `retentionFunnelDashboard.ts`: a funnel "Da demo à conta criada"
  (`$pageview` on `/demo`, `demo_started`, `demo_finished`, `demo_signup_clicked`,
  `account_created`, within 7 days) and a trend of `demo_finished` by `how`.
  `catalogCoverage.test.ts` MUST pass.

**Tests**

- **FR-025**: Screen tests MUST cover: the demo opens with no session; a quarter plays to its end
  and shows the invite; the invite's button address and event; the 4th-down decision reaches the
  step; a refused start shows the limit message; the flag off shows not-found. Server tests MUST
  cover: a whole demo quarter ends on quarter 1's clock; no row is written to any table (count
  rows before and after on the PGlite test database); the per-IP start limit, the snap budget and
  the per-demo cap; a bad situation is refused; the quarter rule leaves a full game at four
  quarters. The tools command's output MUST have a test. Each test MUST fail without its change
  (constitution II).

### Key Entities

- **Demo game**: one visitor's quarter. A random id and seed, the situation, the snap number and
  the plays so far, all held by the browser. It has no row anywhere.
- **Demo teams file**: the frozen data of Kansas City and Philadelphia (names, colors, stadium,
  rosters in the shape `rostersOf` writes), written by a tools command and read by the server.
- **`demo` flag**: a row in `feature_flags`, off by default, that opens the page and its steps.
- **Demo limit counter**: in-memory counts by address for starts and snaps, with no persistence.

## Measurement _(mandatory)_

- **Events** (browser, through `trackEvent`, because the visitor has no account and
  `captureServerEvent` needs a signed-in person; the anonymous id is merged at sign-in, spec 130):
  - `demo_started`: no properties.
  - `demo_finished`: `home_score`, `away_score`, `how` (`played` or `simulated`).
  - `demo_signup_clicked`: no properties.
- **Not sent from the demo**: the live screen's own events and `session_ended`, so the game's
  existing charts keep meaning real games.
- **Dashboards**: two charts on "Redzone · Funil de retenção"
  (`lib/analytics/dashboards/retentionFunnelDashboard.ts`), named in Portuguese like the rest:
  "Da demo à conta criada" (the funnel `$pageview` on `/demo`, `demo_started`, `demo_finished`,
  `demo_signup_clicked`, `account_created`, 7 days, by `$session_entry_utm_source`) and "Como a
  demo termina" (`demo_finished` by `how`). No `offDashboard` reason is needed.
- **Reading the effect**: the funnel's step from `demo_finished` to `demo_signup_clicked`, and
  from there to `account_created`, by source. With few visits a week the owner reads a direction,
  not a proof.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`, since the merge changes the
  analytics.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In a screen test with no session, a visitor opens `/demo`, plays the quarter to its
  end and sees the invite, with 0 login or franchise screens on the way.
- **SC-002**: In a server test, a whole demo quarter adds 0 rows to every table of the test
  database.
- **SC-003**: In a server test, the 11th start from one address within an hour runs 0 snaps and
  gets the "try later" answer.
- **SC-004**: At 360 pixels wide, the live game, the 4th-down choices and the final with the
  invite are fully on screen with no sideways scroll (checked in the running app at
  `localhost:3000/demo` and against the phone artboard).
- **SC-005**: A demo quarter takes about 1 to 2 minutes at the live game's default speed, and the
  player can slow it down with the live game's speed control (checked in the running app). The
  issue's "about 5 minutes" was measured at 1 to 2 minutes; the owner chose on 2026-12-10 to keep
  the default speed and correct this target.
- **SC-006**: `catalogCoverage.test.ts` passes, and after `/sync-dashboards` the two new charts
  answer in Redzone's PostHog.
- **SC-007**: Within four weeks of the flag being switched on, the owner can read in PostHog how
  many visitors started and finished the demo, how many tapped sign-up, and how many created an
  account, by source.

## Assumptions

- **Player notes**: the demo is player-visible, so the spec carries no `Player notes: none` line.
- **Home highlight**: none in the header, on purpose, since the demo is not linked from the home.
  Proposal for the owner, in Portuguese: `**Home highlight**: Demo jogável — Jogue um quarto
inteiro contra a IA, direto no navegador, sem criar conta.`
- **RED-130, RED-129 and RED-131 are merged** (`origin/main` has the funnel events, the guided
  first game and the open sign-up), so `account_created`, the retention funnel dashboard and
  `users.guided_game` exist.
- **The `game` flag may be off** when the demo is on: `/play/signup` is open even then, but the
  new account reaches the game only when the flag is on or the account is invited. The owner
  switches `demo` on only with `game` on.
- **Mixed language.** The demo's own text is Portuguese inside an English live screen. The
  issue asks for Portuguese; the owner accepts the mix until the game is translated.
- **The play call is the staff's.** The demo's "chamada de jogadas" is the live game's existing
  decisions (FR-007). If the owner wants run and pass picking, that is another issue.
- **The limit is a brake.** A per-instance in-memory limit on Vercel can be passed by a scripted
  visitor spread across instances. The cost is CPU only, and the flag closes the page. A stronger
  limit (a shared store) is a follow-up if the numbers ask for it.
- **The state is not signed.** A forged situation only changes the forger's own demo; the snap cap
  and the IP budget bound the cost.
- **Frozen teams drift.** The file holds the rosters of the day it was written; it is rewritten
  with the tools command when the real rosters change, and a demo may differ a little from a
  career's roster.
- **No English.** The issue allows English "if the language is already available". It is not: no
  language selector exists (spec 131).
- **Out of scope**: a team picker; run and pass play calling; a guided trail inside the demo; a
  link from the home or the header; translating the live screen; CAPTCHA; a shared rate-limit
  store; saving a demo's result; option A (the anonymous Supabase login).
