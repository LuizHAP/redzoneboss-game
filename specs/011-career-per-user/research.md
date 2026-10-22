# Research: One Career per Player

Mapped on 2026-10-21 at 562404a2 (the spec's "How it works today" holds the summary). File
references are to that commit.

## D1. The league's season and rosters stay as the base; careers copy them

**Decision**: the 2026 season the migration created (`season-2026`, 256 games, its 32 `team_stats`
rows) and the players' own team, status and contract columns stay in the database as the **base
league**: never owned, never played by the site. A career copies the base season's schedule and
the base rosters when it starts. A season gets an owner column (`career_id`), null for the base
season; everything else a season owns (games, and through them plays, live games, decided plays,
team game stats; team and player season stats) is already keyed by season or by game, so it
belongs to the career through its season.

**Rationale**:

- The Express (local only, dead for the game since RED-82, removed in RED-32) still plays the
  shared season: 57 of its 72 database test files use the seeded season, about 53 of them its games
  and stats, and 21 of its source files call the league's season, hub and live functions. Keeping the
  base season playable leaves all of that untouched instead of rewriting it one issue before it is
  deleted.
- Only `seasons` needs a new owner column. Games, plays, live games, decided plays, team game stats,
  team stats and player stats reach their career through their season, so no second owner column
  can disagree with the first.
- The real NFL schedule stays the source: a copy keeps its weeks, dates, stadiums and matchups.

**Alternatives considered**:

- _A separate schedule template table and delete the shared season_: cleaner model, but breaks the
  Express and about 70 of its test files for a server that leaves in RED-32. Rejected for this
  issue; RED-32 can drop the base season's games if nothing else needs them.
- _`career_id` on every table_: redundant with the season and game keys, and two owner columns can
  drift. Rejected.
- _Generating a new schedule per career (`generateSeasonSchedule`)_: random matchups instead of the
  real 2026 schedule. Rejected.

## D2. A career's roster: a per-career table over the base players

**Decision**: a `career_players` table, one row per league player per career (about 2,500), with
the columns a career can change: `team_id`, `status`, `salary`, `contract_years`, `is_starter`,
`depth_chart_position`. Identity and ratings (`players` name, position, age, OVR, attributes) stay
in `players`, shared. A career's roster is `players` joined to its `career_players`; the base
roster is `players` alone.

The league's roster queries read the roster through one function that returns the right source
for a scope (`rosterOf(scope)`, a Drizzle subquery with the same column names as `players`): the
base scope for the Express and the franchise screen before a career exists, the career scope
everywhere else. A game's scope comes from its season: a game of a season with a career reads that
career's roster, a base-season game the base one, so the live worker, quick simulation and game
finalization pick the right roster without being told (`loadPlayersForWorker`,
`prepareTeamRoster`, `finalizeGame`).

**Rationale**: the spec gives each career its own copy of the base rosters (FR-003, FR-004), but
only those six columns ever change (today only `status`, through the roster screen); copying whole
player rows with new ids would also copy names, ratings and attributes, and change every player id
the stats and plays refer to. About 30 references to those columns exist in league and site code
(the churn map), most of them in `drizzlePlayerRepository`, `rosterService`, `salaryCapService`,
`playerStatsTracker`, `findTeamPlayerLeaders`, the hub snapshot and the worker's roster loaders.

**Alternatives considered**: whole player rows per career (ids change, ratings duplicated, every
stats join changes); overrides only for changed rows (cheaper, but every read merges two sources,
and a trade later would need the full copy anyway). Rejected.

## D3. The player's career comes from the session

**Decision**: `careers` (id, user, team, status `active` or `ended`, started and
ended times), with at most one `active` career per user (a partial unique index). `verifyPlayer`
reads the player's active career with the user row and returns it (`career: { id, teamId,
seasonId } | null`); `teamId` keeps its meaning, now the career's team, so the 16 actions and the
pages that read `player.teamId` keep working. `requireTeamPlayer` becomes "requires a career".
`users.favorite_team_id` stops being read or written (FR-008); the column stays until a later
release drops it (constitution V).

`chooseTeam` starts a career (D4) when the player has none and refuses otherwise; `leaveTeam` ends
the active career (status `ended`, `ended_at`), keeping every row it owns (FR-010). Ended careers are
never read by the game.

**Rationale**: the session is already the only source of the player (RED-82); one read gives the
team, the season and the owner check every query needs.

## D4. Starting a career is one transaction of copies

**Decision**: `startCareer(db, userId, teamId)` in `packages/league`, in one transaction:

1. insert the career (status `active`), relying on the partial unique index to refuse a second one;
2. insert its season: year 2026, status `regular`, week 1, `career_id` set;
3. copy the base season's games with new ids (`gen_random_uuid()`), keeping teams, stadium, date and
   week, status `scheduled`, scores and clock reset (the base season's results, if any, are never
   copied);
4. insert the 32 zeroed `team_stats` rows;
5. copy the base rosters into `career_players`;

Each copy is one `insert … select`, about 2,800 rows in all; SC-003 asks for under 3 s.

**Rationale**: a half-made career (a season without games, a roster missing) would break every
screen; one transaction makes it all or nothing. Copying in SQL avoids moving thousands of rows
through the function.

Game ids change per career, so an address `/play/game/<id>` from before this change no longer opens
(the clean start, spec Assumptions).

## D5. Every read and change is scoped to the career's season

**Decision**:

- Pages read with the career's season id passed explicitly; `resolveCurrentSeasonId` (game
  settings, then the latest year) is no longer called by the site. Its year fallback only considers
  base seasons, so the Express never picks a career's season.
- Queries that today read games with no season filter (`getGames`, `getTeamGames`, its plays
  count, `getPlays`) take the career's season.
- A game named by id (game page, live actions, `simulateGame`, box score, plays) is read only through
  one check, the game's season belongs to the caller's career (`careerGame`), which replaces the
  team-only `teamGame`/`isTeamGame` check; `simulateGame` gains it (today it checks nothing). A game
  of another career answers "not found" (pages) or refuses (actions) without writing (FR-005,
  FR-006, SC-005).
- Roster changes (`setPlayerStatus`) write the career's `career_players` row; `teamPlayerRow`
  checks the player is on the career's team in that career.
- The development season tools (create, reset, playoffs, advance) take the career's season; a reset
  rebuilds the career's season from the base schedule (D4 steps 3–4) and touches no other season.

The contract in `contracts/careerScope.md` lists every query and action with its scope.

**Rationale**: one owner check per entry point is easy to test exhaustively; passing the season
explicitly removes the shared "current season" the deadlock came from.

## D6. The deadlock goes away because careers share no rows

The kickoff's other games (`decideWeekGames`) are the season's other scheduled games of the week,
so with a season per career they are that career's games only, and every snap's reveal writes only
them. Nothing a snap writes is shared: teams, stadiums and base players are only read. Four
careers' live games at once must finish with no `deadlock detected` through the pooler (FR-013,
SC-002), repeated with RED-84's validation method (quickstart).

## D7. What a career keeps of the games its team did not play

From the owner's answer (spec Clarifications) and the map of the standings screens:

- Every number the standings screens show (standings and tiebreakers, rankings, team comparison,
  team stats, leaders) comes from `games`, `team_stats`, `team_game_stats` and `player_stats`;
  `recalculateSeasonStats` rebuilds `team_stats` from completed games only, never from plays.
  `team_game_stats` and `player_stats` are written once, when each game ends (`finalizeGame` from
  plays, `saveSimulationResultIn` from the engine's result).
- So `advanceSeasonWeek`, after it has revealed and finalized every game of the week (the existing
  `revealWeekToEnd` and force-complete steps) and recalculated, deletes the `plays` and
  `decided_plays` of that week's games without the career's team, for a career's season only.
  Deleting before the finalization would lose those games' stats (the one ordering trap).
- The player's own games keep their plays: the game page's box score reads a punt count from them
  and the live game's history uses them.
- One visible change: a team's game history (standings → team) marks a game without plays with a
  red "No plays" and opens an empty list. A game of another team without plays shows its score only,
  with no plays entry.
- FR-015's test simulates a whole week in a career, reads every standings screen, advances, and
  reads them again: same numbers.

Measured locally: about 58 KB of plays and 175 KB of decided plays per game, so this keeps a whole
season under about 3–4 MB per career instead of about 60 MB (SC-004).

## D8. The `users` table through the public data interface

**Decision**: a migration drops the `users_select_public` policy (`using (true)`), leaving
`users_select_own`. No code reads `users` through supabase-js: the site and the Express use Drizzle
as the database owner, and the sign-up trigger is `security definer`, so nothing changes at run
time. Two tests snapshot or recreate the policy (`remoteSchemaMigration.test.ts`,
`realProjectTables.test.ts`) and change with it.

The test for FR-014 runs as the `authenticated` role in PGlite with a session's user id set and
reads `users`: it sees only its own row. The PGlite stub of `auth.uid()` returns null today; it
reads the user id from the request settings as Supabase does (`request.jwt.claim.sub`), so the
policy is exercised for real.

New tables (`careers`, `career_players`) have row-level security on and no policies, like the other
game tables (FR-009).

## D9. The migration is safe for the running site

The migration only adds (`careers`, `career_players`, `seasons.career_id`), replaces the year's
unique constraint (unique per career, and unique among base seasons), and drops one policy. The
site still deployed when Supabase applies it on the push to main keeps working on the base season
until the owner deploys; with the `game` flag off in production meanwhile, no player sees the
switch. The base season's results already in the real project stay (the Express is not there to
play them); they are never copied into a career.

## D10. Tests

- A test helper starts a career through `startCareer` (`careerForTest`), and the site's helpers
  (`teamPlayerForTest`, `twoPlayersForTest`, `teamGameForTest`) give players careers and pick games
  from the career's season. About 16 site test files and 2 league files pick the seeded season's
  games today; they move to the helper. The Express's tests keep the base season.
- The isolation test (FR-012, SC-001): two careers; in the first, a live game played to the end,
  the rest of the week simulated and the week advanced; every screen query and every change of the
  second career is read or attempted before and after, and the second's data is unchanged; every
  change of the first aimed at the second's game, player or season is refused without writing.
- Each scoping change is proven by a test that fails without it (a query without the season filter
  returns the other career's rows).
- Concurrency (SC-002) and space (SC-004) are measured outside `yarn test` (quickstart): PGlite has
  one connection, so it cannot reproduce a deadlock.

## D11. One pull request

The careers, the scoping and the storage cleanup land together: the scoping without careers has no
owner to scope by, and careers without the cleanup fill the free plan. The Express is untouched
except where a league function's signature it calls changes.
