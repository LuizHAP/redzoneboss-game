# Feature Specification: Friends League, One Championship Shared by Friends

**Linear**: RED-20 (https://linear.app/redzonegame/issue/RED-20/liga-com-amigos)

**Feature Branch**: `lpansarini/red-20-liga-com-amigos`

**Created**: 2026-11-30

**Status**: Draft (clarified unattended on 2026-11-30; the owner confirms the decisions in Clarifications)

**Input**: User description: "RED-20: Liga com amigos. Create a league and join with an invite code. Each friend picks a free club and commands it in the same championship. Everyone plays the same calendar. The week advances when everyone marks ready, or at a daily deadline the league owner chooses; the AI plays for whoever is not ready. A game between two humans, with both deciding. Live updates through Supabase Realtime instead of polling the server."

## Original Issue

**RED-20: Liga com amigos**

Project: Modo Carreira · Milestone: Fase 5 · Social · Labels: Feature · no comments.

> ## Contexto
>
> Na referência, dá para criar uma liga, convidar amigos por um código e cada um comandar um clube no mesmo campeonato. O calendário só avança quando todos estão prontos, ou num horário-limite diário. A Central consulta o servidor a cada 5 s para saber quando o dia mudou. Depende de uma carreira por usuário ([RED-11](https://linear.app/redzonegame/issue/RED-11/uma-carreira-por-usuario)) e do servidor no ar ([RED-18](https://linear.app/redzonegame/issue/RED-18/decidir-onde-o-express-roda-em-producao)).
>
> ## Escopo
>
> - Criar liga e entrar por um código de convite. Cada amigo escolhe um time livre.
> - Todos jogam o mesmo calendário. A semana avança quando todos marcam "pronto", ou num horário-limite que o dono da liga escolhe; a IA joga por quem não estiver pronto.
> - Jogo entre dois humanos, com os dois decidindo.
> - Atualização em tempo real pelo Supabase Realtime, em vez de consultar o servidor de tempos em tempos.
>
> ## Pronto quando
>
> - Duas contas jogam a mesma liga, e a semana só avança quando as duas estão prontas ou o prazo vence.

## Clarifications

Nothing was answered by the owner when this spec was written. Every decision below was **decided
unattended, owner to confirm**. Each one is also the default the plan builds on. Changing one is a
spec amendment before the code.

- **Slicing.** The issue is large. P1 is the slice the "Pronto quando" asks for: a league made from
  a code, free clubs, one shared calendar, and a week that closes on all-ready or the deadline, with
  the AI playing for whoever is not ready. Live updates by Supabase Realtime are P2. The game
  between two humans is P3. The offseason between seasons is P3 and is proposed as a separate issue.
  Decided unattended, owner to confirm.
- **The last seated human leaves while members with no club remain.** The league and its world are
  deleted and the group stays as an ordinary group with those members, which is less destructive than
  deleting the group (FR-007, FR-012). The group goes only when its last member leaves. Decided
  unattended, owner to confirm.
- **Season cards from a league world.** `createSeasonCard` is not available to a league member: a
  public card made from the shared world needs a privacy decision (whose name, whose club) that
  nobody has taken. Deleting an own card stays available. Decided unattended, owner to confirm.
- **A league is a light-league group with a world on top.** The friends league reuses the group, its
  code, its members, its invite link and its limits from RED-132, and adds a league (a shared world,
  club seats, readiness and a deadline) to it. Decided unattended, owner to confirm.
- **The account plays one world at a time.** An account in a league plays the league as its game
  while it is the active world. Its solo career is kept, paused and untouched, and comes back when
  the player switches or leaves the league. Joining never ends a solo career. Decided unattended,
  owner to confirm.
- **An account is in one friends league at a time.** It may still be in up to 3 groups in all, as
  RED-132 allows; a league counts as one of them. Decided unattended, owner to confirm.
- **Humans are never fired and the league earns no coach-ranking points.** The coach's job, the
  press conference and job offers of a solo career are off in a league, and the games of a league
  write no `career_game_points`, so the public coach ranking stays a measure of solo careers. The
  league has its own standings. Decided unattended, owner to confirm.
- **The owner starts the league.** Friends gather in a lobby and pick clubs; the owner starts the
  season with at least 2 humans. Free clubs are run by the AI and can be taken at any time, also
  after the start. Decided unattended, owner to confirm.
- **"Ready" is a button the member presses.** Finishing the own game does not mark ready. Pressing
  "Pronto" before the own game is played makes the AI play it, after a confirmation. Decided
  unattended, owner to confirm.
- **The deadline is a daily time of day in the owner's time zone**, chosen when the league is created
  (default 21:00) and changeable by the owner. A week's deadline is the first occurrence of that time
  at least 6 hours after the week opened, so a week never closes minutes after it opens. The owner
  can also close the week now. Decided unattended, owner to confirm.
- **A human out of the playoffs counts as ready.** Decided unattended, owner to confirm.
- **Realtime carries a signal, not data.** The channel tells a member's screen "something changed";
  the screen then reads through the server. No league row is readable through the database's public
  API. Decided unattended, owner to confirm.
- **At most 20 humans per league, as a group**, out of 32 clubs. Decided unattended, owner to
  confirm.

## Design source

This issue adds and changes player-facing screens, and **no artboard was given**. They must be drawn
on the Design canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page
"Carreira", before `/speckit-plan`, with real data from the local database and the game's tokens.
They are **not drawn yet** and I could not open the canvas to check. The build follows the
artboards; until then the layouts in this spec are proposals. The group boards of RED-132 (list,
create, join, group ranking, owner view, invite landing, errors) are the base: spec
`132-light-friends-league/artboards/` holds their canvas export, and the league boards below extend
them.

Each board is drawn for desktop (1280 px) and phone (360 px), dark and light:

1. "Liga · criar (RED-20)": name, daily deadline time (default 21:00), the owner's club, and the
   result with the code and invite link. Reached from the group list's new "Criar liga com amigos".
2. "Liga · sala de espera (RED-20)": the lobby before the start. Members with their clubs or "sem
   clube", the 32 clubs with taken ones marked, "Começar liga" (disabled under 2 humans, with the
   reason), the code and link.
3. "Liga · escolher clube (RED-20)": the free-club picker a friend sees after joining with the code,
   with taken clubs shown and the "club was taken a moment ago" error.
4. "Liga · Central da semana (RED-20)": the Central's week card for a league member. The week, the
   countdown to the deadline, the own game's state, "Pronto" and "Desfazer", and the list of humans
   with ready or not. The career bar without Job, Market, Renewals and Draft.
5. "Liga · semana fechada (RED-20)": the recap after a close: how it closed (everyone ready, deadline
   or owner) and for which humans the AI played.
6. "Liga · gestão do dono (RED-20)": the owner's view: change the deadline, "Fechar a semana agora",
   "Remover" on a member (the club goes back to the AI), with confirmations.
7. "Liga · classificação e calendário (RED-20)": Standings and Schedule with the humans' clubs marked
   with their usernames.
8. "Liga · mudar de mundo (RED-20)": the switch between the league and the solo career, in the career
   bar's header and on the league page, and the empty state when the solo career does not exist.
9. "Liga · convite por link (RED-20)": the invite landing of RED-132 with the league's copy.
10. "Liga · erros e estados (RED-20)": club already taken, league full, already in a league, no
    username yet, deadline passed, eliminated and ready by default, loading, and a lost live
    connection.
11. "Liga · jogo entre humanos (RED-20)", P3 only: the match lobby ("Aguardando o adversário"), the
    call of each side, the opponent's snap arriving, and the fall-back to the AI.

## What the code does today

Read on 2026-11-30 on `origin/main` (`1d6cd021`):

- **A world belongs to one career, a career to one user.** `careers`
  (`packages/database/src/schema/careers.ts`) has `user_id`, `team_id`, `status` and a unique index
  `careers_one_active_per_user`. Seasons (`seasons.career_id`), `career_players`, injuries, drafts,
  press, job, trades and points all hang from the career. 139 non-test files in `packages/league`
  and `packages/website` read `careerId`. `startCareer`
  (`packages/league/src/services/career/startCareer.ts`) copies the base season, its schedule, the
  team stats and every player into a new world for one user. RED-11 made this on purpose, and
  RED-132's spec named the shared league as "a new layer above the careers".
- **The signed-in player has one career and one team.** `verifyPlayer`
  (`game/server/session/verifyPlayer.ts`) joins the user to its one active career and the career's
  latest season, and returns `VerifiedPlayer.career` and `teamId`. `readActiveCareer` does the same
  for `ActiveCareer` (`id`, `teamId`, `seasonId`, `fastForwarding`, `dismissed`). Every action built
  with `playerAction` (`game/server/actions/playerAction.ts`) answers from that. `teamGame` and
  `currentWeekGame` accept a game only when it is the player's own team's game this week.
- **The week advances on the player's request, and only for one career.** The Central's
  `hqPage` (`game/components/hq/hqPage/`) calls `advanceWeek`
  (`game/server/actions/season/advanceWeek.ts`) through `useAdvanceToNextWeek`. It calls
  `advanceSeasonWeek` (`packages/league/src/services/season/advanceSeasonWeek.ts`), which reveals the
  week's decided games, refuses while a game is in progress, locks the season row `for update` so two
  advances of the same week cannot both run, finalizes games, then runs the week's news, injuries,
  coach job, press, `recordWeekPoints`, market, trades, the playoff stage and the employed offer. In a
  playoff week it refuses while the career's own game is still scheduled (`careerGameScheduled`).
- **The AI plays the rest of the week from one kickoff.** `decideWeekGames`
  (`services/backgroundGameSimulation/decideWeekGames/decideWeekGames.ts`) plays every other
  scheduled game of the season's week in memory and stores it in `decided_plays`
  (`schema/liveGames.ts`); `simulateGame` (`game/server/actions/games/simulateGame.ts`) plays the
  player's own game at once. These are the paths "the AI plays for whoever is not ready" reuses.
- **The live game takes one human's calls.** `playSnap`
  (`game/server/actions/games/playSnap.ts`) accepts the offense's call (`run`, `pass`, `punt`, ...
  or `auto`); the defense is automatic. A game's whole situation lives in `live_games` between
  requests, so any server process can play the next snap, and a snap carries a number so a repeated
  request is replayed, not played twice.
- **No scheduler and no push exist.** `packages/website/vercel.json` has no `crons`. Nothing in
  `packages/website` opens a Supabase Realtime channel: `supabase/config.toml` enables `[realtime]`
  and the browser client exists (`lib/supabase/client.ts`, `game/lib/supabase.ts`), and that is all.
  The only freshness hook is `useFreshCentral`, which refreshes after the back button. The reference's
  "poll every 5 s" is not in the game.
- **The light league (RED-132, spec `132-light-friends-league`) is shipped.** Reused as it is:
  - tables `groups`, `group_members` and `group_join_attempts`
    (`packages/database/src/schema/groups.ts`): RLS on and no policy, an 8-character code from a
    31-symbol alphabet, unique;
  - constants `GROUP_MEMBER_LIMIT` 20, `GROUPS_PER_ACCOUNT_LIMIT` 3, `JOIN_ATTEMPT_LIMIT` 5 in
    `JOIN_ATTEMPT_WINDOW_MINUTES` 15 (`packages/shared/src/constants/groups.ts`);
  - the services in `packages/league/src/services/groups/`: `createGroup`, `joinGroup` and
    `findGroupForJoin` (with the lockout), `leaveGroup` (owner handover to the member who joined
    first, group deleted when the last member leaves), `removeMember`, `rotateGroupCode`,
    `previewInvite`, `listPlayerGroups`, `loadGroupPage`, and the locks
    (`lockGroupAccount`, `lockGroupOfMember`);
  - the Server Actions in `game/server/actions/groups/`, the screens in `game/screens/groupsScreen`,
    `createGroupScreen`, `joinGroupScreen`, `groupScreen` and `groupNotFoundScreen`, their parts in
    `game/components/groups/` (`inviteCard`, `copyField`, `confirmPanel`, `removeMemberAction`,
    `rotateCodeAction`, `leaveGroupAction`, `joinCodeForm`), the invite landing
    `app/group/[code]` with its layout, and `gamePaths.groups*`;
  - the events `group_created`, `group_joined` and `group_invite_opened`
    (`lib/analytics/eventProperties.ts`, `eventCatalog.ts`);
  - the privacy rule that a group response carries usernames, teams and points and no email.
    Not reused: the group ranking (`buildGroupBoards`, `groupPointBuckets`), which compares solo
    careers. A league has its own standings.
- **Where the coach ranking writes.** `recordWeekPoints` writes `career_game_points` for the
  career's team each closed week; the public `/ranking` reads them. A league world must not write
  there (see Clarifications).
- **Where careers are deleted.** `deleteCareers`
  (`packages/league/src/services/career/deleteCareers.ts`) and the admin restart remove a user's
  career rows. A league's world needs its own deletion path, since no single user owns it.
- **Language.** The game's own screens are English and the group screens are Portuguese
  (RED-132). The league screens follow the group screens: Portuguese. The tab names of the career
  bar stay English.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Create a friends league and invite by code (Priority: P1)

A coach opens "Grupos", chooses "Criar liga com amigos", types a name, picks the daily deadline time
(21:00 pre-filled) and their own club. They get the league's code and invite link, ready to copy, and
land in the league's lobby.

**Why this priority**: without a league nothing else exists. It reuses RED-132's group and code, so
it is the smallest first step.

**Independent Test**: create a league on a test database and check the group, the league row with
its deadline, the owner's seat on a club, the code, and the `league_created` event.

**Acceptance Scenarios**:

1. **Given** a signed-in coach with a chosen username and no league, **When** they create "Liga dos
   Cornetas" with a deadline of 21:00 and the club of their choice, **Then** a group and a league exist,
   they are the owner and the only member with that club, and the screen shows the code and the link
   with "Copiar".
2. **Given** a coach already in a friends league, **When** they try to create another, **Then** they
   see "Você já está em uma liga com amigos. Saia dela para criar ou entrar em outra." and nothing is
   created.
3. **Given** a coach already in 3 groups, **When** they create a league, **Then** they see RED-132's
   3-group message and nothing is created.
4. **Given** an account that has not chosen its username, **When** it tries to create a league, **Then**
   it is sent to choose the username first, as for a group.
5. **Given** a name outside 3 to 30 characters, **When** they submit, **Then** the field says so.

---

### User Story 2 - Join with a code and take a free club (Priority: P1)

A friend uses the code (typed or by the invite link), sees the league's clubs with the taken ones
marked, and takes a free club. Two friends cannot hold one club.

**Why this priority**: it is the other half of "cada amigo escolhe um time livre" and of the
"Pronto quando" with two accounts.

**Independent Test**: on a test database, join with a right and a wrong code, take a free club, take
a taken club, and take the same club from two requests at once.

**Acceptance Scenarios**:

1. **Given** a league with room, **When** a coach joins with its code, **Then** they become a member
   and see the club picker, with taken clubs showing the username that holds them.
2. **Given** a free club, **When** the coach picks it, **Then** they hold it and see the league's
   lobby or, when the season has started, the league's Central.
3. **Given** a club taken a moment before, **When** the coach picks it, **Then** they see "Este clube já
   tem técnico. Escolha outro." and the picker refreshes.
4. **Given** two coaches picking the same free club at once, **When** both submit, **Then** exactly one
   holds it and the other gets the message above.
5. **Given** a wrong code, a full league or too many attempts, **When** a coach joins, **Then** they see
   RED-132's messages, since the code path is the same.
6. **Given** a member who has joined but holds no club, **When** the week closes, **Then** they are not
   waited for and appear as "sem clube".
7. **Given** a started league, **When** a coach takes a club the AI was running, **Then** they command
   it as it stands, with its record and its roster.

---

### User Story 3 - One calendar, and the week closes on all-ready or the deadline (Priority: P1)

The owner starts the league. Every member plays the same season. Each presses "Pronto" when done
with the week. When all humans are ready, or the deadline passes, the week closes for everyone, and
the AI plays for each human who is not ready.

**Why this priority**: this is the issue's "Pronto quando" and its point. Without it there is no
shared championship.

**Independent Test**: on a test database, run a two-human league through a week closed by both
ready, and another closed by the deadline with one human not ready, and read the season, the games
and the readiness.

**Acceptance Scenarios**:

1. **Given** a lobby with 2 or more humans holding clubs, **When** the owner starts, **Then** one season
   exists for the league with the base schedule, every club has its roster, week 1 is open with its
   deadline, and each human sees the same schedule and standings.
2. **Given** a lobby with fewer than 2 humans, **When** the owner tries to start, **Then** the start is
   refused with "É preciso pelo menos 2 técnicos para começar."
3. **Given** two humans, **When** one presses "Pronto", **Then** the week does not close and the other's
   screen still shows "aguardando".
4. **Given** one ready human, **When** the second presses "Pronto", **Then** the week closes at once:
   both games are final, the AI-vs-AI games are decided, standings update, week N+1 opens with a new
   deadline and readiness cleared. Both see the same standings.
5. **Given** one human ready and one not, **When** the deadline passes, **Then** the week closes within 5
   minutes of the deadline, the not-ready human's game is played by the AI, and the recap says so.
6. **Given** a human who presses "Pronto" before playing their game, **When** they confirm "Seu jogo
   será jogado pela IA", **Then** the game is played by the AI and they are ready.
7. **Given** a human who is ready, **When** they press "Desfazer" before the week closes, **Then** they
   are not ready again and the week waits for them.
8. **Given** the deadline and the last "Pronto" arriving at the same moment, **When** both reach the
   server, **Then** the week closes exactly once and advances by one week, not two.
9. **Given** a human whose club is out of the playoffs, **When** a playoff week opens, **Then** they
   count as ready without pressing, and a human whose club plays is waited for.
10. **Given** a playoff week where a human's game is not played at the deadline, **When** the week
    closes, **Then** the AI plays it (the league does not fail with "Your team has not played its
    game yet").
11. **Given** the last week of the playoffs, **When** the week closes, **Then** the league shows its
    champion and the season as complete. What follows is P3.

---

### User Story 4 - See who is ready and when the week closes (Priority: P1)

On the Central, a member sees the week, the time left to the deadline, their own state and the list
of the league's humans with ready or not. The standings and the schedule show which clubs have a
human.

**Why this priority**: a player has to know what the week waits for. It is the league's whole
interface and it needs no push to ship.

**Independent Test**: a screen test renders the league week card for each state, and a service test
reads it for two members.

**Acceptance Scenarios**:

1. **Given** a league member, **When** they open the Central, **Then** they see the week, the deadline
   with the time left, "Pronto" or "Desfazer", and each human with their club and ready or waiting.
2. **Given** a league member, **When** they open Standings or Schedule, **Then** the league's world is
   shown, and a club with a human carries the username.
3. **Given** a league member, **When** they look at the career bar, **Then** Job, Market, Renewals and
   Draft are absent and every other tab is there.
4. **Given** a member who opens a closed week's recap, **When** it loads, **Then** it says how the
   week closed and for whom the AI played.
5. **Given** a screen opened before another human pressed "Pronto", **When** the member reloads or
   returns to the tab, **Then** they see the new state. Without P2 nothing arrives on its own.

---

### User Story 5 - Switch between the league and the solo career (Priority: P1)

A player with a solo career joins a league and keeps both. The league is the world they play while
it is active, and they switch back and forth in one tap.

**Why this priority**: joining must not cost the player their career. Without a switch, RED-11's
"one career per user" would be broken by this issue.

**Independent Test**: a service test joins a league with an account that has a solo career, switches
both ways, and checks the solo career's season, roster and week are unchanged.

**Acceptance Scenarios**:

1. **Given** an account with an active solo career, **When** it takes a club in a league, **Then** the
   league is the active world and the solo career is untouched.
2. **Given** the league as the active world, **When** the player chooses "Minha carreira", **Then** they
   see their solo career, and the league's week is not affected.
3. **Given** the solo career as the active world, **When** the player chooses the league, **Then** they
   see the league's week and standings.
4. **Given** an account with no solo career, **When** it joins a league, **Then** the league is its only
   world and "Minha carreira" offers choosing a franchise.
5. **Given** a member leaves the league, **When** it is done, **Then** the solo career, if any, is the
   active world again.
6. **Given** the career-start limits (`CAREER_START_LIMITS`), **When** a member joins a league, **Then**
   no solo career is started and no limit is counted.

---

### User Story 6 - The owner runs the league (Priority: P2)

The owner changes the deadline, closes the week now, and removes a member. A removed member or one
who leaves keeps nothing in the league and the club goes back to the AI. Ownership passes on when the
owner leaves.

**Why this priority**: the league works without it in P1 (the owner chose the deadline at creation),
but a stalled friend or a wrong deadline needs a remedy.

**Independent Test**: a service test changes the deadline, closes the week now, removes a member and
lets the owner leave, then reads the league.

**Acceptance Scenarios**:

1. **Given** the owner, **When** they change the deadline to 22:00 and confirm, **Then** the open week's
   deadline is the next 22:00 at least 6 hours after the week opened, and the others see it.
2. **Given** the owner, **When** they choose "Fechar a semana agora" and confirm, **Then** the week
   closes as for a deadline, and the recap says "fechada pelo dono".
3. **Given** the owner, **When** they remove a member, **Then** that club is run by the AI from then on,
   the member is out of the league and out of the ready count at once, and the week closes if everyone
   left is ready.
4. **Given** a member who is not the owner, **When** they call any of these, **Then** it is refused and
   nothing changes.
5. **Given** a member who leaves, **When** it is done, **Then** their club goes to the AI, their solo career
   is the active world, and they can join again with the code if there is room.
6. **Given** the owner leaves a league with other members, **When** it is done, **Then** the member who
   joined first is the owner, as in a group.
7. **Given** the last human leaves, **When** it is done, **Then** the league, its group and its world are
   deleted.

---

### User Story 7 - Live updates through Supabase Realtime (Priority: P2)

A member's screen updates when another human presses "Pronto", takes a club, or the week closes,
with no reload and no polling.

**Why this priority**: the issue asks for it explicitly in place of polling, but the league is
playable without it (User Story 4, scenario 5). Separable: it adds a channel and a client hook, and
changes no rule.

**Independent Test**: a test with two clients on one league: one presses "Pronto", the other's
screen shows it without a reload; a non-member subscribes and receives nothing.

**Acceptance Scenarios**:

1. **Given** two members with the league open, **When** one presses "Pronto", **Then** the other's
   list shows it within 3 seconds, with no reload and no request on a timer.
2. **Given** a member with the league open, **When** the week closes, **Then** their Central shows the
   new week and the recap within 3 seconds.
3. **Given** a person who is not a member, **When** they subscribe to a league's channel, **Then** they
   are refused and receive nothing.
4. **Given** a message on the channel, **When** it is read, **Then** it holds no username, email or
   score, only that something changed; the screen then reads through the server.
5. **Given** a lost connection, **When** it returns, **Then** the screen reads once to catch up, and
   while it is down it shows "Conexão ao vivo perdida" and still works by reload.
6. **Given** a member who closes the tab, **When** they come back later, **Then** the first read is
   current and the screen subscribes again.

---

### User Story 8 - A game between two humans, both deciding (Priority: P3)

When two humans' clubs meet in a week, the game is theirs: each calls their own offense, live,
instead of the AI playing for one of them.

**Why this priority**: it is in the issue, but it reshapes the live game (which is one human's), needs
User Story 7 to feel live, and is not needed for "Pronto quando". Separable: a game between two
humans can be played by the AI for both in P1 and P2, and this story replaces that.

**Independent Test**: a test plays a game of two humans snap by snap, each calling only when their
team has the ball, and checks no call of the wrong team is accepted and the game ends.

**Acceptance Scenarios**:

1. **Given** two humans who meet in the week, **When** the first opens the game, **Then** they see
   "Aguardando o adversário" until the second opens it, or until the deadline.
2. **Given** both open it, **When** the game starts, **Then** each calls plays only while their team has
   the ball, and the server refuses a call from the team that does not (the defense stays automatic,
   as in `playSnap` today).
3. **Given** a call waiting on one human, **When** 60 seconds pass, **Then** the server plays `auto` for
   that call and says so.
4. **Given** a snap a human sent twice, **When** the server gets both, **Then** the snap is played once
   and the second is replayed (the existing snap number).
5. **Given** one human who never opens the game, **When** the deadline passes, **Then** the AI plays
   that side, the game finishes, and the week closes.
6. **Given** a finished game of two humans, **When** both are ready, **Then** the week closes with that
   result in the standings.

---

### User Story 9 - The seasons after the first (Priority: P3)

When the season is complete, the league moves to the next one: the offseason, the draft, renewals and
the market, for several humans.

**Why this priority**: "mesmo campeonato" asks for it in time, but a first season is a complete
slice, and these systems (`runOffseason`, drafts, renewals, market, trades) are each one human's
today. Proposed as its own issue.

**Independent Test**: not part of this issue's build. Written so the boundary is clear: the league
stops at "season complete" with the champion, and the owner sees "A próxima temporada ainda não está
disponível nas ligas com amigos."

**Acceptance Scenarios**:

1. **Given** a completed season, **When** a member opens the Central, **Then** they see the champion, the
   final standings and the message above, and no action that would start a next season for one
   human.

---

### Edge Cases

- A coach who joins and leaves before the start holds no club and costs nothing.
- Two coaches take the same club at once: one succeeds (User Story 2).
- The owner removes a member in the same moment that member presses "Pronto": the removal wins, the
  readiness is gone with the member, and the week closes at most once.
- Everyone but one human has left or been removed and the last one is ready: the week closes.
- A league of one human (the others left): the week closes when they press "Pronto" or at the
  deadline, so a lone owner can finish the season.
- The deadline passes while a human is in a live game: the AI finishes the game from where it stands,
  as `advanceSeasonWeek` does for a game in progress today.
- A human has a bye week: they still press "Pronto".
- A week with no humans waiting (all ready) closes at once, so several weeks may close in one day. The
  daily deadline limits only a week that waits.
- The week closes while a member has the league open on a stale screen: their next action answers
  "A semana já fechou." and the screen reloads.
- A club's human leaves in the middle of the season: the AI runs it from that roster, and its record
  stays.
- A solo career is fast-forwarding (`career_busy`): joining a league does not wait for it; the league
  is a different world.
- A player dismissed in a solo career (`career_dismissed`) can still use the league; the league's
  actions are not blocked by the solo career's dismissal.
- The game is closed to the public and the account is not invited: every league action answers
  `game_closed`, as every action does.
- A league's group name and a member's username are shown as plain text, never as markup.
- An admin account does not take a club in a league, as admins are kept out of the rankings.
- The league's world is large (a season of games, rosters, plays of the human games): old weeks'
  plays are dropped as `removeOtherGamesPlays` does for a career, keeping the summaries that the
  standings need.

## Requirements _(mandatory)_

### Functional Requirements

**League, club seats and the group underneath**

- **FR-001**: A signed-in account with a chosen username MUST be able to create a friends league
  with a name of 3 to 30 characters, a daily deadline time and a club of its own. The creation MUST
  create a group (RED-132's `groups`, with its code, owner and member limits) and the league on it,
  in one transaction.
- **FR-002**: A league MUST be 1:1 with a group. Joining, leaving, removing a member, rotating the
  code, the invite link, the lockout on wrong codes, the 20-member limit, the 3-groups-per-account
  limit and the owner's handover MUST be RED-132's code, not copied. A league adds rules on top of
  those and changes none of the group's own.
- **FR-003**: An account MUST be in at most one friends league at a time. The league counts as one of
  the account's 3 groups.
- **FR-004**: A club seat MUST tie one human to one club of one league. A club MUST have at most one
  human and a human at most one club in a league, enforced by the database under concurrent
  requests, not only by the screen.
- **FR-005**: A member who joined and holds no club MUST be shown as "sem clube" and MUST NOT be
  waited for.
- **FR-006**: A club with no human MUST be run by the AI, in every way a club of the base league is
  run today. Taking a free club after the start MUST give the human the club as it stands.
- **FR-007**: Removal, leaving and the owner's handover MUST free the club to the AI at once. The
  last human leaving MUST delete the league, its group and its world (FR-012).
- **FR-008**: An account that has not chosen its username (`usernameChosen` false) MUST NOT create or
  join a league and MUST be sent to choose one, as for a group.
- **FR-009**: Admin accounts MUST NOT take a club.

**The shared world**

- **FR-010**: Starting a league MUST create one world for it: one season, one schedule, one copy of
  the base rosters and team stats, the same as `startCareer` makes for one user, shared by every
  member. The world MUST NOT be copied per member.
- **FR-011**: The world's data (season, games, plays, standings, rosters, news) MUST be readable by
  the league's members through the screens they already use, and by no one else. The shape of the
  world MUST be decided in the plan so that no member's solo career data is touched and no solo
  career's reads return league data.
- **FR-012**: The league's world MUST have its own deletion, run when the last human leaves, since
  `deleteCareers` deletes by user. A league that is abandoned MUST NOT keep running: a league whose
  members all removed themselves or whose owner deleted the account MUST be cleaned.
- **FR-013**: The start MUST require at least 2 humans holding clubs and MUST be done by the owner
  once. Before the start the league is a lobby with no world.

**The active world**

- **FR-014**: An account MUST have one active world: its solo career or its league. Joining a league
  and taking a club MUST make the league active and MUST NOT end, pause in data, or change the solo
  career in any way. Leaving MUST make the solo career active again.
- **FR-015**: A member MUST be able to switch the active world in one action, from the league's page
  and from the career's header, with no data change.
- **FR-016**: Every screen and action that reads "the player's career and team" (`verifyPlayer`,
  `readActiveCareer`, `playerAction`, `teamGame`, `currentWeekGame`) MUST resolve the active world's
  season and the member's club, so the Central, Roster, Schedule, Standings, News and the live game
  work in a league without a copy of each screen.
- **FR-017**: In a league the Job, Market, Renewals and Draft tabs MUST be hidden and their paths
  MUST answer "not found" or send the member to the Central. The coach's job (trust, dismissal),
  press conferences, job offers and employed offers MUST NOT run in a league. A human MUST NOT be
  dismissed.
- **FR-018**: The games of a league MUST NOT write `career_game_points`, and `recordWeekPoints`
  MUST NOT run for a league's world. The public coach ranking MUST be unchanged.

**Readiness and the week**

- **FR-019**: Each human MUST have a ready flag for the open week. "Pronto" sets it, "Desfazer"
  clears it until the week closes. Closing a week clears every flag.
- **FR-020**: "Pronto" before the member's own game is played MUST ask for a confirmation, then have
  the AI play that game with the existing instant path and set the flag. Finishing the game does
  not set the flag.
- **FR-021**: A human whose club is out of the playoffs (`outOfThePlayoffs`) MUST count as ready for
  every later week, and a human whose club has no game that week (a bye) MUST still press "Pronto".
- **FR-022**: The week MUST close when every human holding a club is ready, at the moment the last
  flag is set, or when the deadline passes, or when the owner closes it. The closing MUST be the
  existing `advanceSeasonWeek` pipeline for the league's world, with no second pipeline, with the
  guards that assume one human (the playoff guard of `careerGameScheduled`, the career's dismissal
  and press steps) skipped for the league.
- **FR-023**: A week MUST close exactly once, whatever reaches the server at the same time (the last
  "Pronto", the deadline job, the owner, a member's request). The closing MUST rely on the season
  row lock that `advanceSeasonWeek` already takes and on a check of the week it closes, so a late
  request cannot advance a second week.
- **FR-024**: For each human not ready when the week closes by the deadline or by the owner, the AI
  MUST play their game and the recap MUST say so. A game in progress MUST be finished by the AI from
  where it stands.
- **FR-025**: The deadline MUST be a daily time of day in the owner's time zone. A week's deadline
  MUST be the first occurrence of that time at least 6 hours after the week opened. The owner MUST
  be able to change the time, and the open week's deadline MUST be recomputed under the same rule.
  The values (6 hours, 21:00 default) MUST be named constants.
- **FR-026**: A week whose deadline has passed MUST close within 5 minutes of it, with no member
  needing to be online. The plan MUST name what triggers it (the platform has no scheduler today:
  `vercel.json` has no crons) and MUST also close an overdue week on the first read or action of any
  member, so a missed trigger heals itself.
- **FR-027**: The playoff weeks MUST work: a human's playoff game not played at the close MUST be
  played by the AI, and the season MUST end with a champion. Starting a next season is out of
  scope (User Story 9).

**Live updates**

- **FR-028**: P1 MUST work without a push: a screen reads its state on open, after the member's own
  action and when the tab regains focus. It MUST NOT poll on a timer.
- **FR-029**: With P2, a change of readiness, a club taken or released, a member joining or leaving,
  and a week closing MUST send one signal on a Supabase Realtime channel of that league, after the
  change is committed. The signal MUST carry no personal data and no score. The screen MUST then
  read through the server.
- **FR-030**: Only members of the league MUST be able to subscribe to its channel. The channel's
  authorization MUST be tested for a member, a non-member, a removed member and `anon`. Realtime's
  own change feed MUST NOT be used on a league table: the tables keep RLS on with no policy.
- **FR-031**: A lost connection MUST show a clear state, MUST NOT stop the league from working by
  reload, and MUST read once on reconnect.

**Human against human (P3)**

- **FR-032**: A game between two humans MUST let each human call the plays of their team while it
  has the ball, with the server refusing a call from the other side. The server remains
  authoritative (constitution IV): the client never invents a play.
- **FR-033**: A call not made within 60 seconds MUST be played as `auto`. A human who does not open
  the game by the deadline MUST be played by the AI. Both values MUST be named constants.
- **FR-034**: A repeated snap MUST be replayed, not played twice, with the existing snap number.

**Privacy and access**

- **FR-035**: Every new table MUST have row level security on and no read or write policy for
  `anon` or `authenticated`. The server's own connection reads them, and each server function MUST
  check the caller's membership before it returns anything of a league. An access test MUST prove
  both layers, as `usersPolicy.test.ts` and RED-132 do.
- **FR-036**: A non-member asking for a league MUST get the same "not found" as for one that does
  not exist.
- **FR-037**: A response to a member MUST carry usernames, clubs, the week's state and the world's
  public game data. It MUST NOT carry an email, and no account id beyond what the screen needs to
  act on the member's own seat and, for the owner, on removal.
- **FR-038**: The migration MUST only add tables and columns. It MUST be safe for the previous release
  running on the new schema (constitution V).
- **FR-039**: The privacy text (`components/privacyPolicy/privacySections.ts`) MUST say that the
  username, the club and the results are shown to the members of the leagues the player joins. The
  founder approves the wording before the merge, as with RED-132.

**Screens and copy**

- **FR-040**: The league screens MUST follow the artboards of Design source. Their copy MUST be in
  Portuguese, with these messages: "Você já está em uma liga com amigos. Saia dela para criar ou
  entrar em outra."; "Este clube já tem técnico. Escolha outro."; "É preciso pelo menos 2 técnicos
  para começar."; "Seu jogo será jogado pela IA. Marcar como pronto?"; "A semana já fechou."; "Fechada
  pelo dono."; "Conexão ao vivo perdida."; "A próxima temporada ainda não está disponível nas ligas
  com amigos." Final wording follows the artboards.
- **FR-041**: The screens MUST have loading, empty and error states, work at 360 px, and reach every
  action by keyboard with tap targets of at least 44 px.

**Scope**

- **FR-042**: No file of `packages/engine` MUST change. The scoring and the simulation rules MUST NOT
  change. The league uses the existing instant and live paths.
- **FR-043**: A solo career MUST behave exactly as before for an account that is in no league: the
  same tests pass.

**Measurement**

- **FR-044**: The events of Measurement MUST be one entry each in `eventProperties.ts` and
  `eventCatalog.ts`, sent only through `trackEvent` and `captureServerEvent`, and charted in
  `engagementDashboard.ts`. `catalogCoverage.test.ts` MUST pass.

**Tests**

- **FR-045**: Each requirement MUST ship with a test that fails without it: creation and its limits;
  the club seat (taken, concurrent); the start; the week closed by all-ready, by the deadline, by the
  owner and by a double trigger; the AI playing for a not-ready human and for a playoff game; the
  out-of-playoffs readiness; the world switch with the solo career unchanged; the hidden tabs; no
  `career_game_points` from a league; the removal, leaving and handover with the club to the AI;
  the access test through `anon` and `authenticated`; the league screens' states; the copy; the
  events with `serverEventsForTest` and a mocked `trackEvent`; and, in P2 and P3, the channel's
  authorization and the human game's turn rule.

### Key Entities

- **Friends league**: the group of RED-132 plus a league: a start state (lobby, running, complete),
  the daily deadline time and the owner's time zone, and, once started, its world.
- **League world**: the one season of the league with its schedule, rosters, team stats, injuries,
  news and games. Shared by the members. Same shape as a career's world, with no single user.
- **Club seat**: one human on one club of one league, with the date taken.
- **Week readiness**: for the open week, each human's ready flag and when it was set.
- **Week close**: a record of how a week closed (all ready, deadline, owner), when, and for which
  humans the AI played. Read by the recap.
- **Active world**: which of the solo career or the league an account is playing now.
- **League signal** (P2): the "something changed" message on a league's channel.
- **Human game** (P3): a game of the week between two humans, with each side's pending call.

## Measurement _(mandatory)_

- **Events** (server, `captureServerEvent`, unless said):
  - `league_created`: `group_id`, `deadline_hour` (the hour 0 to 23 in the owner's zone).
  - `league_club_taken`: `group_id`, `humans` (humans holding clubs after it), `after_start`
    (boolean).
  - `league_started`: `group_id`, `humans`.
  - `league_ready_set`: `group_id`, `week`, `ready` (boolean, false for "Desfazer"), `game_played`
    (whether the member's own game was already final).
  - `league_week_closed`: `group_id`, `week`, `via` (`all_ready`, `deadline` or `owner`), `humans`,
    `humans_ready`, `ai_played` (how many humans the AI played for). Sent once per closing, with
    the owner's or the last mover's person; for a deadline close, with the owner's.
  - `group_joined` and `group_created` gain an optional `league` boolean. Creating a league sends
    `league_created` and no `group_created`.
  - P3 only: `game_started` and `game_finished` gain `opponent_human` (boolean).
  - Realtime (P2) has no event of its own: it carries a signal and changes no rule. Its health is read
    by the tests and by the share of `league_ready_set` followed by a close, not by a new event.
- **Features**: `friends_league` in `featureCatalog.ts`, "The league's week card opening".
- **Dashboard** "Redzone · Engajamento" (`engagementDashboard.ts`) gains:
  - "Ligas com amigos: criadas, iniciadas e semanas fechadas por dia".
  - "Como a semana fecha": `league_week_closed` by `via`, to see whether friends are ready or the
    deadline does the work.
  - "Da liga criada à primeira semana fechada": funnel `league_created`, `league_club_taken` (2 or
    more humans), `league_started`, `league_week_closed`, within 14 days.
  - "Prontos por semana": `league_week_closed` by `humans_ready` against `humans`, and `ai_played`, to
    see how often a friend is absent.
- **Reading the effect**: the owner reads how many leagues reach a second human, how many start,
  how many weeks close and by what, and whether leagues are still closing weeks 3 weeks after the
  start. These tell whether playing with friends is a habit or a first-day novelty.
- **After the merge**: `/finish-issue` runs `/sync-dashboards`.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Two accounts play one league: the week stays open until both press "Pronto" or the
  deadline passes, then closes once, in the service test and in a browser run with two sessions.
- **SC-002**: A week with one human not ready closes within 5 minutes of the deadline with no member
  online, and the not-ready human's game is final.
- **SC-003**: 0 weeks close twice and 0 weeks are skipped when the last "Pronto", the deadline job
  and the owner act at the same moment, over 100 repetitions of the race test.
- **SC-004**: Two members read the same standings, row for row.
- **SC-005**: An account's solo career has the same season, week and roster after joining, playing,
  switching and leaving a league.
- **SC-006**: Through `anon` and `authenticated`, 0 rows of any new table come back, and a non-member
  is refused on the league's channel (P2).
- **SC-007**: After P2, a "Pronto" reaches the other member's screen within 3 seconds, with 0
  requests on a timer.
- **SC-008**: A league's games add 0 rows to `career_game_points`; the public ranking is the same
  before and after.
- **SC-009**: `catalogCoverage.test.ts` passes, and within a week of the merge the owner can read in
  PostHog the leagues created, how weeks close and the funnel.
- **SC-010**: The league screens fit 360 px with every action reachable.

## Assumptions

- **Player notes**: derived from this spec; players see new league screens and a changed Central for
  league members.
- **Home highlight**: none in the header. Proposal for the owner, in Portuguese: "Liga com amigos —
  Cada um comanda um clube no mesmo campeonato: a semana só avança quando todos estão prontos."
- **Language.** The copy is Portuguese, as the group screens are. The career bar's tab names stay
  English. Switching is a copy change only.
- **The light league is not replaced.** Groups without a league keep their ranking. A league's group
  shows the league instead of the ranking, since its members share one world and one standings.
- **Human count.** The group's 20 members cap the humans of a league; the other clubs are AI. The
  owner may start with as few as 2.
- **Time zone.** The owner's zone is read from the browser at creation and stored as an IANA name.
  A change of it is not offered in this issue.
- **Platform.** The deadline trigger (a scheduled function on the host, or a scheduled job in
  Supabase) is a plan decision. The requirement is the 5 minutes of FR-026 plus the self-healing
  read. If the host's plan cannot run a job every 5 minutes, the plan MUST say which trigger it
  uses and what tolerance follows, and the owner confirms the tolerance.
- **Realtime.** The signal design (FR-029, FR-030) assumes a private channel per league authorized by
  membership, with the server as the only sender. If the plan finds Realtime cannot authorize by
  this membership, it must say so before building, not fall back to a public channel.
- **Cost.** A league's world is one career's worth of rows, shared by up to 20 humans, which is
  cheaper per human than 20 solo careers. The 500 MB limit RED-11 named is the reason old weeks'
  plays are dropped (Edge Cases).
- **Not validated here**: the offseason, draft, renewals, market and trades of a league (User Story
  9); trades between humans; chat; spectators; leagues of more than 20 humans; the league's own
  ranking points; notifications by email when the week closes; and leagues that join the public
  coach ranking.
- **Risks**: the largest is FR-016. 139 files read `careerId`, and the plan must find the smallest
  seam (the resolution of the active world) rather than touch each one. Others: a deadline trigger
  that is late (FR-026), a world big enough to slow a close (the close runs the same pipeline as
  one career, plus the AI playing for up to 20 humans), and the human game's turn rule (P3).
