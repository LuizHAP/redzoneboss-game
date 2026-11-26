# Research: Admin Restarts Their Career From Zero

Everything below was read on this branch after merging `origin/main` (RED-128, `db4d66bb`). The
migration facts come from the foreign keys of the test database, which is built by applying every
file in `supabase/migrations` to an empty PGlite (the same database the tests and CI use), not from
the Drizzle schema files.

## R1. The table list, verified against the migrations

**Decision**: the spec's list stands: 22 rows, 25 tables, deleted in the order of R2. No table is
added to it and none is removed.

**Rationale**: the migrated database has 44 public tables. Its foreign keys give these children for
the parents a career reaches:

| Parent                         | Children (column, `on delete`)                                                                                                                                                                                                                                                               |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `careers`                      | `career_dismissals`, `career_game_points`, `career_job_standings`, `career_players`, `career_press_questions`, `career_season_goals`, `career_trades`, `drafts`, `players.career_id`, `seasons.career_id` (all `career_id`, no action)                                                       |
| `seasons`                      | `career_dismissals`, `career_game_points`, `career_job_standings`, `career_press_questions`, `career_season_goals`, `career_trades`, `drafts`, `games`, `offseason_player_changes`, `player_stats`, `team_stats` (no action), `league_news` (cascade), **`game_settings.current_season_id`** |
| `games`                        | `career_game_points`, `career_job_standings`, `plays`, `team_game_stats` (no action), `decided_plays`, `live_games` (cascade)                                                                                                                                                                |
| `players`                      | `career_players.player_id`, `career_trade_players.player_id`, `offseason_player_changes.player_id` and `.replaced_by`, `player_stats.player_id` (no action), `player_attributes` (cascade)                                                                                                   |
| `drafts`                       | `draft_picks`, `draft_prospects` (no action)                                                                                                                                                                                                                                                 |
| `career_dismissals`            | `career_job_offers.dismissal_id` (no action)                                                                                                                                                                                                                                                 |
| `career_trades`                | `career_trade_players.trade_id` (cascade)                                                                                                                                                                                                                                                    |
| `users` (what is not a career) | `admins`, `saved_games`, `user_settings` and `game_invites`/`welcome_emails`/partner tables through `invited_by`, `sent_by`, `added_by`, `marked_by`, `changed_by` (all untouched)                                                                                                           |

Every child above is a row of the spec's table, except `game_settings` (R3). The 19 tables the
restart never touches are `admins`, `feature_flags`, `game_invites`, `game_settings`,
`league_identity`, `league_rules`, `newsletter_signups`, `newsletter_signups_analytics`,
`partner_applications`, `partner_prospect_contacts`, `partner_prospect_status_changes`,
`partner_prospects`, `saved_games`, `simulation_calibration`, `stadiums`, `teams`, `user_settings`,
`users`, `welcome_emails`. The spec's "never touched" list omits the two newsletter tables; they
have no link to a career.

Differences from the spec: none in what is deleted. Added knowledge: `game_settings.current_season_id`
(R3), `saved_games.season_id` is a plain text column with no foreign key (only `saved_games.user_id`
has one) and no code reads or writes the table, so nothing can be left dangling that anything reads.
No trigger, view or function in the migrations reads a career table (the only ones are the
sign-up functions on `auth.users`).

**Alternatives considered**: reading the Drizzle schema only (what the spec did): it gives the same
list today but cannot see a table a migration created by hand. Rejected as the only source; it is
kept as the drift guard instead (R9).

## R2. How the delete is written

**Decision**: `deleteCareers(db, userId)` in `packages/league/src/services/career/`, in one
`db.transaction`, split into step files so each stays under 150 lines. It reads the scope once (the
user's career ids and their season ids; both lists are short), locks the careers rows
(`select ... for update`, as `marketRows.ts` does) and deletes children first:

1. `decided_plays`, `live_games` (game ids by sub-select on the season ids)
2. `plays`, `team_game_stats`
3. `career_game_points`, `career_job_standings`, `career_season_goals`
4. `career_job_offers` (dismissal ids by sub-select), `career_dismissals`
5. `career_press_questions`
6. `career_trade_players`, `career_trades`
7. `draft_picks`, `draft_prospects`, `drafts`
8. `offseason_player_changes`, `player_stats` (season ids, or the career's rookie ids), `team_stats`,
   `league_news`
9. `games`
10. `career_players`
11. `player_attributes`, `players` where `career_id` is a deleted career
12. `seasons`, `careers`

It returns `{ careersDeleted, active }` where `active` is the active career's id, team and
season position (year, week) read before the delete, or `null`.

**Rationale**: no new `on delete cascade`, and no table or column change (indexes only, R11). Sub-selects, not
id lists, for games and plays: a career has 272 games and tens of thousands of plays, and `in (...)`
with that many parameters is slow and capped. The explicit deletes of `decided_plays`, `live_games`,
`league_news` and `player_attributes` (cascades) cost nothing and keep the function readable
without knowing the foreign keys. The row lock makes a concurrent market, trade or offseason
transaction of the same career wait, and the delete then removes what it left; a request that
arrives after the commit finds no career and is refused.

**Alternatives considered**: `on delete cascade` on `careers` and `seasons` through a migration
(rejected: a one-way change to shared tables for an admin tool, and the constitution's migration
rules); deleting by `select id` lists (rejected for size); `truncate` (never, shared tables).

## R3. What could block the delete: `game_settings.current_season_id`

**Decision**: the delete does not clear the pin. If a career season were pinned the foreign key
fails at `delete from seasons`, the transaction rolls back and the action answers `failed`. A test
pins the season and asserts the rollback (every row still there).

**Rationale**: the only code that writes the pin is `createSeason` in
`packages/league/src/services/season/createSeason.ts`, called with `setAsCurrent`; it creates a season
with `career_id` null, the shared league's. `resolveCurrentSeasonId` says "a career's season is never
the current one". The game's `createSeason` action does not call it. So the pin is shared state
that this tool must not write; silently clearing it to make the delete pass would change the league
for every player.

**Alternatives considered**: set `current_season_id` to null inside the delete (rejected: writes the
shared league); skip the career whose season is pinned (rejected: leaves a half-deleted admin).

## R4. Where ranking data lives and is cached

**Decision**: nothing to clear. The deleted `career_game_points` rows are the only ranking data of a
career.

**Rationale**: `loadRankingBoards` reads `readPointBuckets` and `readRankedUsers` on each call and
builds the boards from them (`getRankingPage` reads the session cookie, so `/ranking` is dynamic; no
`unstable_cache`, `revalidate` or `use cache` is in the ranking code). `readPointBuckets` already
leaves out admins and users who turned off `showInRanking`, so an admin was never on the boards.
`readRankedUsers` picks a user's team from the active career, else the latest; with no career it
simply has no team for that user, who is not on a board in the first place. The one writer,
`recordWeekPoints`, inserts a row per finished game of a career season.

## R4b. After the restart, what a new account's career starts with

`startCareer` is the single start path: a `careers` row, the season (week 1), the copy of the base
schedule, `team_stats` for 32 teams, a `career_players` copy of every league player and the first
press question (`openFirstGameQuestion`). Reset Season and a normal first pick both end there, so the
"fresh roster, job, press, news, draft, ranking" of the spec are exactly what `startCareer` creates
(job standings, trades, news, draft and ranking rows are written later, by week and offseason
code, so an empty set is the starting state: "A career with no rows is at its starting values").

## R5. Change Team: keep the archive, or delete?

**Decision**: Change Team deletes, like the restart (FR-020). It keeps its own button, its own
dialog text and its own event value (`change_team`), and goes to the team selection.

**Rationale** (read from the code):

- Today `leaveTeam` calls `endCareer`: `status = 'ended'`, every row stays under the admin's `user_id`
  (`endCareer.test.ts` asserts it). The new career begins from `startCareer`, fresh.
- Nothing a player or the admin opens reads an ended career: `verifyPlayer`, `readActiveCareer`,
  `listCareers` and the fast-forward read only `status = 'active'`.
- But two readers do cross careers by `user_id`: `readPointBuckets` sums `career_game_points` over
  every career of a user, and `readRankedUsers` falls back to the latest ended career's team. With
  an archive, the ranking of the account carries points of a career that is no longer played, while
  the new career starts at zero. That is the ranking being out of step with the roster and the job,
  which the owner ruled out ("é como se fosse uma conta nova"). It is hidden today only because
  admins are left out of the boards, a rule that could change (FR-011).
- The restart deletes every ended career anyway (FR-005), so an archive survives only until the
  next restart.
- A single delete path is the smaller thing to test and the one whose isolation the tests prove.

**Consequence the owner should see**: Change Team and Restart now do the same thing; they differ in
label and wording; both land on `/play/franchise?restarted=true`, team selection with the board's
confirmation line (R12). If the owner wants Change Team to keep an archive, that is a scope
change to FR-020, not a plan detail.

**Alternatives considered**: keep `endCareer` for Change Team and add a "delete the ended ones" step
(rejected: still leaves the ended career's rows until the next tool use, and two code paths);
make Change Team choose the new team first and then delete and start in one transaction (rejected: a
different flow with its own screens, not in the approved boards); remove the Change Team button
(rejected: the owner asked for all tools).

**Left as it is**: `chooseCareerTeam`, which `chooseTeam` still calls. The `?change=true` page was
removed afterwards (R12).

## R6. Reset Season: delete and start again, in one transaction

**Decision**: a league function `restartCareerWithTeam(db, userId, teamId)`:
`db.transaction(tx => { deleteCareers(tx, userId); startCareer(tx, userId, teamId) })`. The action
takes no input; `teamId` is `player.career.teamId` from the verified session.

**Rationale**: `startCareer` opens its own `db.transaction`; inside a transaction Drizzle turns it
into a savepoint, which is how `chooseCareerTeam` already composes `endCareer` and `startCareer`. A
failure in `startCareer` (for example a team id that no longer exists) rolls back the delete, so the
admin is never left without a career (SC-004). The partial league `resetSeason`
(`packages/league/src/services/season/resetSeason.ts`) is no longer called by the game; it stays,
with its tests and the background-simulation test that uses it, because removing league code is not
a line of this spec.

**Alternatives considered**: extend the league `resetSeason` to also reset the roster, job, press,
trades, news, draft and ranking (rejected: a second hand-written list of what a career owns, which
`startCareer` already knows); two requests, delete then choose a team (rejected: a failure between
them leaves no career).

## R7. One event, three tools

**Decision**: one event `admin_career_restarted` with `tool: 'restart' | 'change_team' | 'reset_season'`,
`career_id`, `team_id`, `careers_deleted`, `from_year`, `from_week`, `offDashboard` with the
fast-forward's reason. Sent by a shared helper after the league function returns, so only a
committed delete sends it. For `reset_season`, `team_id` is the team the new career starts with.

**Rationale**: the three are one kind of act (an admin deleting their career), read together in the
event list; three events would triple the catalog and `eventProperties` entries for nothing the
owner reads separately. A `tool` property splits them when wanted. The dashboards filter admins out,
so a chart would show nothing (as for `admin_career_fast_forwarded`).

**Alternatives considered**: three events (rejected as above); no event for Change Team and Reset
Season (rejected: the owner reads what admins do on the live site from the event list).

## R8. The panel, the dialog and what the client reads

**Decision**:

- `hqDevTools/` becomes `hqAdminTools/` (`hqAdminTools.tsx`, `types.ts`, `adminTools.ts` with each
  tool's copy, `components/adminToolCard/`, `components/typedConfirmDialog/`,
  `hooks/useAdminTool.ts`). The old `resetSeason.ts` helper (a `confirm()` and an `alert()`) is
  deleted.
- `DevelopmentToolsProvider` gets a `username` prop (GameShell already has it) and a second reader,
  `useAdminTools()` returning `{ isAdmin, username }`. `useDevelopmentToolsEnabled()` stays the
  reader of the shared-league tools (Start season, Generate playoffs). The panel reads
  `useAdminTools()` only.
- One `TypedConfirmDialog` (Radix `Dialog`, the game's `Dialog`/`Input`/`Label`/`Button`) serves the
  three tools: props are the copy, the word to type (the username), the action to run and what to do
  on success. Busy state and error line live in the dialog; the button is disabled while busy, so a
  second click runs nothing.
- After Restart the client calls `router.push(gamePaths.franchiseRestarted)`; the layout renders again
  with `team = null`, and `FranchiseProvider` already follows the server's team ("A page the server
  renders again brings the team it read"), so no old team stays. Change Team calls
  `leaveTeam()` directly (the franchise context's `clearFranchise` swallowed the result; it was
  removed in R12) then `router.push(gamePaths.franchiseRestarted)`.
  Reset Season calls the action, closes the dialog and `router.refresh()`; the team is the same.
- The franchise page reads `restarted`, and passes `careerDeleted` (true only when the value is
  `'true'` and `player.admin`) to `FranchiseScreen`, which shows the board's line in an `Alert`
  (`variant="success"`, `role="status"`).

**Rationale**: reuses what exists (provider in GameShell, `Dialog`, `Alert`). The
username check compares the trimmed input with the exact username (case-sensitive; usernames are
case-insensitive unique but the admin types their own).

**Alternatives considered**: reading the username from `useAuth` (rejected: it holds the Supabase
user, whose email is not the game's username); a separate `AdminToolsProvider` (rejected: a second
provider for one more prop); a `confirm()` for Change Team (rejected: the owner asked for a typed
confirmation wherever it deletes).

## R9. Tests with real rows, and a guard against a table added later

**Decision**: a league fixture `careerWithEverythingForTest` (in `packages/league/src/testing/`)
starts a career and writes at least one row in each of the 25 career-owned tables (played games with
plays, box scores, live and decided plays, standings, goals, a dismissal with an offer, trades with
players, a draft with prospects and picks, offseason changes, news, a rookie with attributes and
stats, ranking points), plus an earlier `ended` career of the same user. `countRowsForTest(db)` counts
every public table. The tests assert, from counts and from the rows themselves:

- every row owned by the user's careers is gone (per table), active and ended;
- every other table's count and rows are unchanged (the other player's career, the shared league,
  the account tables);
- a pinned career season rolls everything back;
- a drift guard: the children of `careers`, `seasons`, `games`, `players`, `drafts`,
  `career_dismissals` and `career_trades` read from `pg_constraint` are all in the expected list, so a
  later migration that adds a career-scoped table fails the test until the delete handles it.

The action tests (PGlite, `playerAction`, the session helpers) prove the refusals and the isolation
through the real actions, in production mode, with row counts.

**Rationale**: the owner's rule is "tests that cannot fail"; a count per table before and after is
what fails if the delete misses one or reaches too far.

## R10. Boards against the contracts (read from the local sources in the session scratchpad, `canvas134/project/`)

The sources of AdminToolsCentral, RestartDialog and RestartAfter match `contracts/adminToolsUi.md` and
`contracts/franchiseRestartedUrl.md`, apart from the deviations the spec already approves:

- the dialog field asks for the admin's username, not `RESTART`;
- the cards carry no "Live site and local" or "Local only" tag, and Change Team and Reset Season have
  the new hints;
- one dialog serves the three tools (the board draws Restart's only).

RestartConfirm and RestartConfirmPhone are the same dialog source (`RestartDialog`) with the typed
text and layout props; the phone layout stacks the actions with Cancel last. Version 70 of the
canvas itself was not opened (no access to it from this task); the local sources are what was read.

## R11. Delete cost at production size, and the indexes

Postgres checks every foreign key of a deleted row by looking for referencing rows. Where the
referencing column has no index (leading column) each check is a sequential scan of the child table.
The test database showed these foreign keys without one, on the delete's paths: `plays.game_id`,
`career_players.player_id`, `career_trade_players.player_id`, `offseason_player_changes.player_id`
and `.replaced_by`, `career_game_points.game_id`, `career_job_standings.game_id`,
`player_stats.season_id` and `team_stats.season_id` (second column of their primary keys).
`team_game_stats.game_id` is covered by its `(game_id, team_id)` unique constraint. Other season
foreign keys without an index (`career_*.season_id`, `drafts`, `career_trades`) point at tables with a
few rows per career and are left alone.

**Decision**: nine plain `CREATE INDEX` statements in
`supabase/migrations/20261126205650_career_delete_foreign_key_indexes.sql` (generated by
`yarn db:generate`; no `CONCURRENTLY`, per `docs/DATABASE_MIGRATIONS.md`).

**Measurement** (PGlite on the migrated test database, `analyze` after the load; 5 users with 2
careers each = 10 careers, 2 816 games, 332 800 plays, 25 360 player stats; `deleteCareers` of one
user's 2 careers, two runs each):

| Schema                | `deleteCareers` of 2 careers |
| --------------------- | ---------------------------- |
| without the indexes   | 12 685 ms and 12 931 ms      |
| with the nine indexes | 115 ms and 113 ms            |

About 110 times faster here; the real project holds more careers' plays than this load, so the
unindexed time there grows with the plays table, the indexed one with the rows deleted.

## R12. Review and browser-check fixes

- **Fast-forward race**: `readCareerScope` reads each career's fast-forward mark after the row lock
  and throws `CareerBusyError` when one is held; `playerAction` answers it as `career_busy`. The
  check in `verifyPlayer` runs before the lock, so a run an admin started in between was missed.
- **Change Team lands like Restart**: `leaveTeam` goes to `/play/franchise?restarted=true`. The
  `?change=true` variant (title, Cancel, "Currently managing") and `gamePaths.franchiseChange` are
  gone, so the selection page can no longer archive a career through `chooseCareerTeam`; a player
  with a team is always sent to the Central. `chooseTeam` itself still calls `chooseCareerTeam`
  (an action called directly with another team while a career is active still archives it).
- **Dead code**: `clearFranchise` is removed from the franchise context, because `leaveTeam` now
  deletes every career and nothing calls it.
- **Navigation order**: `restartCareer`, `leaveTeam` and `resetSeason` pass `refreshes: false`, so
  the client's `router.push` (or `router.refresh` for Reset Season) is the only thing that decides
  where the admin lands.
- **Dialog**: the confirm needs a non-empty username; the shared dialog's close button gets a 44px
  touch area (a pseudo-element, no visual change).
- **Files**: `careerDeletion/deleteGameRows.ts` became `deleteLiveAndPlayRows.ts`,
  `deleteSeasonRows.ts` and `deleteGames.ts`.
