# Feature Specification: Admin Restarts Their Career From Zero, Also on the Live Site

**Linear**: RED-134 (https://linear.app/redzonegame/issue/RED-134/admin-recomecar-a-carreira-do-zero-tambem-no-site-no-ar)

**Feature Branch**: `lpansarini/red-134-admin-recomecar-a-carreira-do-zero-tambem`

**Created**: 2026-11-26

**Status**: Clarified (owner answers of 2026-11-26), ready for implementation

**Input**: User description: "RED-134: Admin: recomeçar a carreira do zero, também no site no ar. An admin can restart their own career from zero, as if the account were new, on the live site too. They go back to team selection with nothing of the previous career. Only the admin's own career is affected, never the shared league or other players. The tools that touch the shared league stay local-only."

**Player notes**: none

## Original Issue

**RED-134: Admin: recomeçar a carreira do zero, também no site no ar**

State: In Progress · Team RedzoneGame · no project, no milestone, no labels · no comments.

> Pedido do dono (2026-11-26), testando a Central: "seria legal se resetasse desde o 0, como se fosse uma nova conta", "já que agora não é local mais".
>
> Hoje as ferramentas de desenvolvimento (Change Team, Reset Season e as de criar temporada e gerar playoffs) só funcionam no ambiente local. Na RED-128 elas passam a aparecer só para admin. O "Reset Season" zera só a temporada atual (jogos, placares, estatísticas) e mantém elenco, trocas, emprego, coletivas, notícias, draft e contratos.
>
> Objetivo: um admin consegue, também no site no ar, recomeçar a própria carreira do zero, como se fosse uma conta nova: volta para a escolha de time, sem nada da carreira anterior. Só a carreira do próprio admin é afetada, nunca a liga compartilhada nem outros jogadores. As ferramentas que mexem na liga compartilhada continuam só no ambiente local.

## Clarifications

### Session 2026-11-26

- Q: Does the restart archive the career, as Change Team does today (`endCareer` marks it `ended` and keeps every row), or delete it? → A: It **deletes** the admin's career and all its data for good, "como uma conta nova". This includes the career's rows in the public coaches' ranking. Owner decision of 2026-11-26. (FR-004, FR-009)

- Q: Does the restart delete the admin's earlier ended careers (left by Change Team) or only the
  active one? → A: **All of the admin's careers**, active and ended: a new account has none.
  Owner decision of 2026-11-26. (FR-005)
- Q: Should Change Team and Reset Season also open on the live site? → A: **Yes**, for admins, on
  the live site and locally. Owner: "acho que todos, como só o admin acessaria, não veria problema.
  Mas precisa corrigir tb o elenco, emprego e ranking, não pode deixar nada fora de sincronia, é
  como se fosse uma conta nova". So every admin career tool leaves the career fully consistent, with
  nothing out of step: Reset Season stops being the partial reset and starts the career again
  (FR-016), and Change Team deletes instead of archiving (FR-020, with the reasoning in
  `research.md`). The tools that touch the league everyone shares (create season, generate
  playoffs) stay development-only. Owner decision of 2026-11-26. (FR-001, FR-003, FR-016, FR-017,
  FR-020)
- Q: Where does the tool live? → A: Only on the Central's admin panel, not in `/admin`. The
  artboards are approved. Owner decision of 2026-11-26. (FR-002, Assumptions)
- Q: What does the admin type to confirm? → A: Their own username (the boards show `RESTART`; the
  build uses the username, an approved deviation from the board). Reset Season, now destructive,
  needs the typed confirmation too, and so does Change Team now that it deletes. Owner decision of
  2026-11-26. (FR-013)

## Design source

Canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), version 70, page "Carreira", right of the RED-128 boards: "Central · ferramentas de admin (RED-134)" (AdminToolsCentral.dc.html), "Recomeçar do zero · confirmação (RED-134)" (RestartConfirm.dc.html, the dialog itself in RestartDialog.dc.html), "Recomeçar do zero · celular, tema claro (RED-134)" (RestartConfirmPhone.dc.html) and "Recomeçar do zero · depois (RED-134)" (RestartAfter.dc.html). **Approved by the owner on 2026-11-26.** Local copies of the board sources are in the session
scratchpad (`canvas134/project/`). Approved deviations of the build from the boards:

- The confirmation asks for the admin's username, not `RESTART` (the board's field label, placeholder
  and check change; the layout does not).
- The three career tools (Restart, Change Team, Reset Season) show on the live site and carry **no**
  "Local only" tag. The tags are dropped from all three cards, since none is limited to development
  any more. The hints of Change Team and Reset Season are reworded for what they now do (FR-016,
  FR-020). The board still shows the older behaviour of those two.
- Change Team and Reset Season use the same dialog as Restart (the boards draw only Restart's), with
  their own title, description and lists, because they are destructive too.
- The panel's heading, the "Only admins see this box" note and the three-card grid follow the
  board. The success line of "Recomeçar do zero · depois" ("Your career was deleted. Choose a team to
  start again.") shows on team selection after a restart (FR-012).

## What the code does today

Read on `main` after RED-128 merged (PR #126, `db4d66bb`). This spec is built on it.

- **Who may use the development tools.** After RED-128, `developmentToolsEnabled(isAdmin)`
  (`packages/website/game/lib/developmentTools.ts`) is `isAdmin && NODE_ENV !== 'production'`.
  `DevelopmentToolsProvider` (`game/lib/developmentToolsProvider.tsx`) is in `GameShell` and holds
  only `isAdmin`; `useDevelopmentToolsEnabled()` is its single reader. The Server Actions
  `leaveTeam`, `resetSeason`, `createSeason` and `generatePlayoffs` (`game/server/actions/me/`,
  `game/server/actions/season/`) refuse with `not_allowed` unless `developmentToolsEnabled(player.admin)`.
- **The panel.** `HqDevTools`
  (`game/components/hq/hqPage/components/hqDevTools/hqDevTools.tsx`), on the Central, returns `null`
  unless the tools are enabled, and shows **Change Team** and **Reset Season**.
- **Change Team** calls `leaveTeam`, which calls `endCareer`
  (`packages/league/src/services/career/endCareer.ts`): the career gets `status = 'ended'` and
  every row stays ("an ended career is archived, not deleted"). The player was sent to
  `/play/franchise?change=true` (as built, the tool now lands on `?restarted=true`, research R12).
- **Reset Season** calls `resetSeason`, which resets only `player.career.seasonId` through
  `packages/league/src/services/season/resetSeason.ts`: it deletes the season's games, plays, box
  scores, team stats and player stats and writes the schedule again. Roster, trades, job standings,
  press, news, draft, contracts and ranking points stay, so the career is left out of step with its
  own season. It never touches a season with `career_id` null.
- **Create season and Generate playoffs.** `createSeason` only answers the career's own season id (a
  career begins with its season). `generatePlayoffs` works on `player.career.seasonId`. Neither
  touches the shared base season.
- **Careers.** `careers` (`packages/database/src/schema/careers.ts`) has one `active` row per user
  (partial unique index `careers_one_active_per_user`) and any number of `ended` ones.
  `startCareer` copies the base season's schedule into a new season of the career, creates
  `team_stats` for 32 teams and copies every league player (`players.career_id is null`) into
  `career_players`. A new account has no career row, so `verifyPlayer` returns `career: null` and
  the page `app/play/franchise/page.tsx` shows team selection. `chooseCareerTeam` calls `endCareer`
  then `startCareer`.
- **Session.** `playerAction` (`game/server/actions/playerAction.ts`) gives the action
  `player.userId`, `player.admin` and `player.career` (`id`, `teamId`, `seasonId`) read from the
  session, and answers `career_busy` while an admin fast-forward runs on the career. A dismissed
  career is refused unless the action sets `allowDismissed`.
- **Ranking.** `readPointBuckets`
  (`packages/league/src/repositories/ranking/rankingRows.ts`) already leaves out admins and users who
  turned off `showInRanking`. An admin's `career_game_points` never reach the public boards today.
- **Analytics.** `admin_career_fast_forwarded` (`eventCatalog.ts`, `eventProperties.ts`, sent by
  `admin/server/actions/careers/sendRunEnded.ts`) is the precedent for an admin event: server-side,
  `offDashboard` because the dashboards filter admin accounts out.

## What a career owns in the database

Everything below hangs from `careers.id` directly or through a season, a game, a draft, a
dismissal, a trade or a rookie of the career. The restart deletes it, in one transaction, children
first.

| Table                                   | How it reaches the career                                           | Restart |
| --------------------------------------- | ------------------------------------------------------------------- | ------- |
| `live_games`, `decided_plays`           | `game_id` of a game of a career season (FK cascade)                 | deleted |
| `plays`, `team_game_stats`              | `game_id` of a game of a career season (no cascade)                 | deleted |
| `career_game_points`                    | `career_id` (and `user_id`)                                         | deleted |
| `career_job_standings`                  | `career_id` (also holds `game_id`, `season_id`)                     | deleted |
| `career_season_goals`                   | `career_id`                                                         | deleted |
| `career_job_offers`                     | `dismissal_id` of a dismissal of the career                         | deleted |
| `career_dismissals`                     | `career_id`                                                         | deleted |
| `career_press_questions`                | `career_id`                                                         | deleted |
| `career_trade_players`                  | `trade_id` of a trade of the career (FK cascade)                    | deleted |
| `career_trades`                         | `career_id`                                                         | deleted |
| `draft_picks`, `draft_prospects`        | `draft_id` of a draft of the career                                 | deleted |
| `drafts`                                | `career_id`                                                         | deleted |
| `offseason_player_changes`              | `season_id` of a career season                                      | deleted |
| `player_stats`                          | `season_id` of a career season, or `player_id` of a career's rookie | deleted |
| `team_stats`                            | `season_id` of a career season                                      | deleted |
| `league_news`                           | `season_id` of a career season (FK cascade)                         | deleted |
| `games`                                 | `season_id` of a career season                                      | deleted |
| `career_players`                        | `career_id`                                                         | deleted |
| `player_attributes`                     | `player_id` of a career's rookie (FK cascade)                       | deleted |
| `players` with `career_id` = the career | rookies the career's offseasons generated                           | deleted |
| `seasons` with `career_id` = the career | the career's seasons                                                | deleted |
| `careers`                               | the row itself                                                      | deleted |

Checked against the migrations, not only the schema files: the foreign keys of the database built
from `supabase/migrations` (the test database) give the same 22 tables, with the same parents. No
table added by a later migration is missing from the list. Two things the list does not carry are
worth knowing (see `research.md`): `game_settings.current_season_id` points at a season, so a pinned
career season would block the delete (the transaction would fail and change nothing; the shared
league's season is the only one the game ever pins), and `saved_games.season_id` is a plain column
with no foreign key (nothing reads or writes the table).

Never touched, by construction (the restart selects only what the list above reaches, always
starting from the admin's own `user_id`):

- The shared league: `seasons`, `games`, `plays`, `team_game_stats`, `team_stats`, `player_stats`,
  `league_news` of seasons with `career_id` null; `players` and `player_attributes` with `career_id`
  null; `teams`, `stadiums`, `league_rules`, `league_identity`, `simulation_calibration`,
  `game_settings`.
- Every other account's careers and everything under them (including other admins').
- The account: `users` (email, username, `show_in_ranking`, `favorite_team_id`, avatar, profile),
  `admins`, `game_invites`, `welcome_emails`, `feature_flags`, `user_settings` (theme, speed,
  tutorial progress) and `saved_games` (no code reads it).
- The partner area: `partner_applications`, `partner_prospects` and their contacts and status
  changes.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Restart my career from zero (Priority: P1)

An admin, on the live site, is on the Central with a career in progress. They open the admin tools,
choose **Restart from zero**, read what will be deleted, confirm, and land on team selection exactly
as a brand-new player would. After they pick a team, they start the first week of a fresh career.

**Why this priority**: it is the owner's request. It lets the owner test the new-player journey on
the real site without a second account.

**Independent Test**: with an admin account that has a career with played games, a draft, trades and
press answers, run the restart in a test database. Afterwards the account has no career row, the
rows of the table list above are gone, and `/play` answers `/play/franchise`.

**Acceptance Scenarios**:

1. **Given** an admin with an active career, **When** they confirm the restart, **Then** the career
   and every row in "What a career owns" are deleted in one transaction and the admin is sent to
   `/play/franchise`.
2. **Given** the restart finished, **When** the admin chooses a team, **Then** `startCareer` runs as
   for a new account: a new season in week 1, the first press question open, the roster copied from
   the shared league.
3. **Given** the restart finished, **When** the admin looks at the career's ranking, history, news,
   job, draft or trades, **Then** nothing of the previous career is there.
4. **Given** a second player (not admin) with a career, **When** the admin restarts, **Then** the
   second player's career, season, roster and ranking points are byte-for-byte unchanged.

---

### User Story 2 - A confirmation that makes a mistake hard (Priority: P1)

Deleting is permanent, so none of the career tools runs on one click. The admin sees what is deleted
and what is kept, and must type their own username before the confirm button works. The same
dialog serves Restart, Change Team and Reset Season, each with its own wording.

**Why this priority**: the action cannot be undone, on the live site, with the admin's real account.

**Independent Test**: a component test, for each of the three tools: the confirm button is disabled
until the typed text equals the username; Cancel and Escape close the dialog and call nothing.

**Acceptance Scenarios**:

1. **Given** the dialog is open, **When** the typed text is empty or different from the username,
   **Then** the confirm button is disabled.
2. **Given** the typed text equals the username (the check ignores surrounding spaces), **When** the
   admin confirms, **Then** the action runs once, the button shows a busy state and a second click
   does nothing.
3. **Given** the dialog is open, **When** the admin cancels or presses Escape, **Then** nothing is
   deleted.
4. **Given** the action answers a failure, **Then** the dialog stays open with a short message and
   nothing was deleted (the transaction rolled back).

---

### User Story 3 - Only admins, only their own career (Priority: P1)

A player who is not an admin never sees the tool, and calling its Server Action directly changes
nothing. An admin cannot name a career or an account: the action takes no input and deletes only
the careers of the signed-in session's `user_id`.

**Why this priority**: it deletes data for good, now in production.

**Independent Test**: call the action as a non-admin with a career and as a visitor: both are
refused and every row stays. With two admins, restarting one leaves the other's career whole.

**Acceptance Scenarios**:

1. **Given** a signed-in player who is not an admin, **When** the action is called, **Then** it
   answers `not_allowed` and deletes nothing.
2. **Given** no session, **Then** it answers `not_signed_in` and deletes nothing.
3. **Given** an admin whose career is fast-forwarding, **Then** it answers `career_busy` and deletes
   nothing.
4. **Given** an admin who was dismissed and has not chosen an offer, **When** they restart, **Then**
   it works (a dismissed career is a valid one to throw away).
5. **Given** an admin with no career (already at team selection), **Then** the tools are not offered
   and each action answers `not_allowed` ("There is no career to restart").
6. **Given** the tools run in production, **Then** the same refusals hold for Change Team and Reset
   Season: a non-admin, a visitor and a career in fast-forward each lose 0 rows.

---

### User Story 4 - Change Team and Reset Season leave nothing out of step (Priority: P1)

Change Team and Reset Season open on the live site too, for admins. Neither leaves a half-reset
career: the roster, job, press, news, draft, ranking points and trades always agree with the season
they belong to, as in a new account. **Reset Season** starts the career again with the same team.
**Change Team** deletes the career and goes to team selection. The tools that touch the league
everyone shares (**Start season**, **Generate playoffs**) stay development-only.

**Why this priority**: the owner asked that every admin tool work as a new account, on the real site
and not only on a development machine. Reset Season today resets only the games and stats, which
leaves a roster, a job and ranking points from a season that no longer exists.

**Independent Test**: with an admin career that has played games, trades, press answers, a draft and
ranking points, run Reset Season in a test database in production mode. Afterwards the admin has
exactly one career, active, with the same team, a season in week 1, a roster copied from the shared
league, the first press question open, and none of the old rows. Call `createSeason` and
`generatePlayoffs` in production as an admin: both refuse.

**Acceptance Scenarios**:

1. **Given** an admin with an active career, **When** they confirm Reset Season, **Then** all their
   careers (the active one and the ended ones) are deleted and a new career starts with the team the
   admin had, through `startCareer`, in one transaction.
2. **Given** Reset Season finished, **Then** the season is in week 1, the roster is the shared
   league's, the job standings, trades, news, draft, press (except the first question), ranking
   points and stats are empty, and no row of the old career is left.
3. **Given** Change Team confirmed, **Then** all the admin's careers are deleted and the admin lands
   on team selection with no old team, as after a restart.
4. **Given** production and an admin, **Then** the panel shows Restart, Change Team and Reset Season
   with no "Local only" tag, and **Start season** and **Generate playoffs** stay hidden (and their
   actions refuse).
5. **Given** development and an admin, **Then** the panel shows the same three tools, and the
   shared-league tools show where RED-128 put them.
6. **Given** a non-admin in any environment, **Then** the panel is not rendered.

---

### Edge Cases

- **A game is in progress** (a live game with a situation in `live_games`, or a week's decided plays
  waiting to be shown): the restart deletes them with the career. A request of the open game that
  arrives afterwards finds no game and shows the game's existing "not found" state; the admin is
  already being sent to team selection.
- **Two tabs, or a double confirm**: the second call finds no career and answers `not_allowed`; the
  first is the only one that deletes. Nothing is half-deleted.
- **The admin has ended careers from earlier Change Team uses**: the restart deletes them too
  (FR-005), with every row they own, so none stays behind in the ranking points, the seasons or the
  players.
- **Reset Season on a dismissed career**: the dismissal belongs to the old career and goes with it;
  the new career starts with the team the old one had, with no open dismissal.
- **Reset Season fails after the delete** (for example the team no longer exists): the transaction
  rolls back, the old career stays whole and the dialog shows the failure.
- **The restart fails midway** (database error): the transaction rolls back, the career is whole, the
  dialog shows the failure and the admin can try again.
- **The game is closed for players** (`feature_flags` `game` off): admins still play, so they can
  restart. A closed game does not block this tool for an admin.
- **A career season is pinned in `game_settings.current_season_id`**: not expected (the game pins
  only the shared league's season), but the foreign key would block the delete: the transaction
  fails, nothing changes and the action answers `failed`. A test covers it. The plan checked this.
- **Ranking cache**: none. The boards are computed on every request from `career_game_points`, so
  the deleted rows are gone from the next read; an admin was never on the boards anyway
  (`research.md`).
- **After restart, the browser still holds the old team** (the franchise context): the client clears
  it and the server renders `/play/franchise` with `team = null`, so no old team name or colors
  appear.

## Requirements _(mandatory)_

### Functional Requirements

In FR-004 to FR-010, "the restart" also names the delete that Change Team (FR-020) and Reset Season
(FR-016) perform: they share one league function and one set of rules.

- **FR-001**: An admin MUST be able to restart their own career from the game on the live site and
  on a local machine. The three career tools (Restart, Change Team, Reset Season) are available to
  admins in every environment, unlike the shared-league development tools.
- **FR-002**: The tools MUST sit in the Central's admin panel (`HqDevTools`, which is renamed for
  what it now holds) and be visible only to admins. A non-admin never sees them, in any
  environment. They are not added to `/admin`.
- **FR-003**: The panel MUST show Restart, Change Team and Reset Season to an admin in production
  and in development, with no "Local only" tag. The panel no longer depends on
  `developmentToolsEnabled`. **Start season** and **Generate playoffs** (and `createSeason` and
  `generatePlayoffs`) keep `developmentToolsEnabled(isAdmin)`.
- **FR-004**: The restart MUST delete the signed-in admin's career and every row listed in "What a
  career owns in the database", for good. It MUST NOT archive.
- **FR-005**: The restart MUST delete every career of the admin: the active one and the `ended` ones
  Change Team left, because a new account has none (clarification of 2026-11-26).
- **FR-006**: Everything in FR-004 and FR-005 MUST be deleted in **one database transaction**. Any
  failure MUST leave all of it in place.
- **FR-007**: The restart MUST NOT delete or change the shared league, any other account's career,
  the account itself, the admin's rights, invites or username, or the settings listed under "Never
  touched".
- **FR-008**: Each Server Action MUST take no input. It MUST derive the account only from the verified
  session (`player.userId`) and the career from that account's own rows. There is no parameter that
  names an account or a career.
- **FR-009**: Each Server Action (restart, Change Team, Reset Season) MUST refuse a non-admin with
  `not_allowed`, a visitor with `not_signed_in`, an admin with no career with `not_allowed`, and a
  career being fast-forwarded with `career_busy`. It MUST accept a dismissed career
  (`allowDismissed`). Each refusal deletes nothing.
- **FR-010**: The league function that deletes MUST live in `packages/league/src/services/career/`
  (for example `deleteCareer.ts`, next to `endCareer.ts`), take the database and the `userId`, and
  run in `db.transaction`. It is the only code that deletes career rows, and its tests count the rows
  of every table before and after.
- **FR-011**: The public coaches' ranking MUST show nothing of the deleted career. Today admins are
  left out of the boards, so this holds already; the deletion of the admin's `career_game_points`
  keeps it true if that rule changes.
- **FR-012**: After a successful restart the admin MUST land on `/play/franchise` showing team
  selection, as a brand-new player does: no old team in the header, the career bar or the franchise
  context, and no "changing franchise" banner. Team selection shows the approved board's line "Your
  career was deleted. Choose a team to start again." for an admin who arrived from a restart, and
  never for anyone else.
- **FR-013**: Each of the three tools MUST confirm in a dialog that lists what is deleted (the
  career, its seasons, games and stats, the roster and trades, the job, press, news and draft, the
  ranking points) and what is kept (the account, the username, the shared league and other
  players), says it cannot be undone, and enables its confirm button only after the admin types
  their own username (surrounding spaces ignored). The title and description say what the tool
  does (restart, change team, start again with the same team).
- **FR-014**: The confirm button MUST show a busy state while the action runs and MUST NOT run it
  twice. A failure MUST show a short message in the dialog.
- **FR-015**: After the commit, each of the three actions MUST send one event,
  `admin_career_restarted`, with a `tool` property saying which one ran (see Measurement).
- **FR-016**: **Reset Season** MUST stop being the partial reset. It MUST delete every career of the
  admin, as the restart does, and start a new career with the team the admin had, through
  `startCareer` (the path a new player takes), in one transaction: the season at its start, a fresh
  roster, job, press, news, draft and ranking, with nothing of the old career left. The action
  takes no input; the team comes from the verified session's active career. The league's
  `resetSeason` is no longer called by the game.
- **FR-017**: Create season and Generate playoffs MUST stay development-only: they touch the league
  every player shares, and the shared-league tools do not change.
- **FR-018**: The tools' texts MUST be in English, as the rest of the game.
- **FR-019**: A test per requirement MUST fail with the change reverted: the row counts per table,
  the isolation from other careers and from the shared league, and each refusal.
- **FR-020**: **Change Team** MUST delete every career of the admin, as the restart does, and send
  the admin to team selection, instead of ending the career and keeping it as an `ended` one.
  Reason, from the code (`research.md`): an archived career keeps its roster, trades, job standings
  and ranking points under the admin's account while a new career starts from zero, which is the
  out-of-step state the owner ruled out; and the restart would delete that archive on the next use
  anyway (FR-005).

### Key Entities

- **Career**: one admin's run of the game with a team: a `careers` row and everything the table in
  "What a career owns" lists. A restart deletes the whole set.
- **Shared league**: the base season, the league's players, teams and stadiums, with `career_id`
  null. Every career copies it; the restart never writes it.
- **Admin account**: a `users` row with an `admins` row. The restart is the only career-deleting
  action, and it is the account's own.

## Measurement _(mandatory)_

- **Events**: one new server event, `admin_career_restarted`, sent by each of the three actions
  after the transaction commits, as the admin (`captureServerEvent` with the player). One event with
  a `tool` property (`restart`, `change_team`, `reset_season`) and not three events: they are one
  kind of act, read together in the event list. Properties: `tool`, `career_id` (the deleted active
  career's id, which stays in older events), `team_id`, `careers_deleted` (number, the active one
  plus any ended ones), `from_year` and `from_week` (where the career was). It carries
  the account id by the usual route, never the email. Entries in `eventProperties.ts` and
  `eventCatalog.ts`, in the style of `admin_career_fast_forwarded`.
- **Features**: none. This is an admin tool, not a part of the game players use.
- **Dashboards**: none. The event is `offDashboard` in the catalog with the same reason as the
  fast-forward ("An admin tool: the dashboards filter admin accounts out, so it is read in the event
  list"), so `catalogCoverage.test.ts` stays green. The owner reads it in PostHog's event list.
- **History**: nothing in PostHog is deleted. Old events of the career (`franchise_chosen`,
  `game_finished`, `press_answered`, `admin_career_fast_forwarded`) stay with their `career_id`,
  which no longer exists in the database. Admin accounts are already filtered out of the
  dashboards, so the history does not skew a chart. The next `franchise_chosen` is a normal event.
- **After the merge**: `/finish-issue` runs `/sync-dashboards` only if the merge changes a
  dashboard; here it does not.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: After a restart, Change Team or Reset Season, 100% of the rows of the career's tables
  for that admin (active and ended careers) are gone, and 0 rows of the shared league, other
  accounts and the admin's account changed (shown by a row count of every table before and after).
- **SC-002**: A restart takes under 10 seconds from the confirm click to the team-selection screen
  for a career with a full season of games.
- **SC-003**: A non-admin, a visitor and a career in fast-forward each get a refusal and lose 0
  rows, on every call of each of the three actions.
- **SC-004**: A restart, Change Team or Reset Season that fails leaves 0 rows deleted, and Reset
  Season never leaves the admin with no career.
- **SC-006**: After Reset Season the admin has exactly one career, active, with the same team, a
  season in week 1 and no row of the old one, so no table (roster, job, ranking, trades, news,
  draft) is out of step with the season.
- **SC-005**: The owner can walk the new-player journey (choose a team, play week 1) on the live
  site with the admin account, without a second account, in one session.

## Assumptions

- RED-128 (PR #126) is merged. This spec relies on `DevelopmentToolsProvider`,
  `developmentToolsEnabled` and the refusals in `createSeason` and `generatePlayoffs`, which stay;
  `leaveTeam` and `resetSeason` change (FR-020, FR-016).
- The tools live only on the Central, where the owner met the need, in the panel that is today
  "Development Tools". They are not added to `/admin` (owner, 2026-11-26): `/admin` lists other
  people's careers, and a restart there would blur "only my own".
- No table or column changes: the restart deletes rows. The deletes go in child order, so no
  foreign key needs `on delete cascade`. One migration adds indexes on foreign-key columns, because
  the delete's foreign-key checks scanned whole tables (`research.md` R11).
- The admin's `user_settings` stay, so the tutorial does not play again. "As a new account" is about
  the career, not the preferences.
- `saved_games` is not read by any code; it is not touched.
- The ranking already leaves admins out; the deletion of their points is for the owner's rule, not
  for a visible change on the boards.
- The panel's texts, the dialog and its states follow the artboards on the canvas "Redzone Boss
  Admin"; this spec fixes what the tool does and shows, not its drawing.
- Texts are English, as the rest of the game.
