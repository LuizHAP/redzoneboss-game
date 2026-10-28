# Research: Admin fast-forwards a career through real weeks

Code map taken on 2026-10-27 from `main` at a21ab390.

## How a week moves today

- `advanceWeek` (`website/game/server/actions/season/advanceWeek.ts`) wraps
  `advanceSeasonWeek` (`league/services/season/advanceSeasonWeek.ts`). In a playoff week it refuses
  while the team's own game is `scheduled` and decides the round's other games
  (`decideRoundGames`). In any week it reveals the decided plays (`revealWeekToEnd`), refuses while
  a game of the week is not `completed` or is `in_progress`, then closes the week in one
  transaction (stats, `current_week + 1`, other games' plays removed, `advanceSeasonStage`:
  playoffs seeded after the last regular week, rounds closed, champion recorded, season
  `completed`).
- The team's own game is played live: `kickoff` → `executeLiveOpeningKickoff` (which also decides
  the week's other games, `decideWeekGames`) and Sim to End → `finishLiveGame`. Both are facade
  methods on `BackgroundGameSimulationFacade`.
- The Central's flow without a live game calls `simulateGame` (quick sim, scoring plays only) on
  each scheduled game from the browser, then `advanceWeek`.
- Next season: `startNextSeason` → `runOffseason` (`league/services/offseason/runOffseason.ts`),
  idempotent, requires a `completed` season.
- Nothing locks a career; nothing marks a test career; no admin event exists; no `maxDuration` is
  set (Vercel's default 300 s applies).

## D1. One week, one step, through the live path

- **Decision**: a league function `fastForwardWeek` plays exactly one step of a career:
  1. season `completed` → `runOffseason` (the next season at week 1);
  2. the team's game of the current week is `scheduled` → `executeLiveOpeningKickoff(game, 'away')`
     then `finishLiveGame(game)`, then `advanceSeasonWeek`;
  3. a regular-season week with no game for the team (bye) → `decideWeekGames` with no live game +
     `saveDecidedPlays`, then `advanceSeasonWeek` (it reveals them);
  4. a playoff week the team is not in → `advanceSeasonWeek` (it decides the round).
- **Rationale**: the same functions a player's kickoff, Sim to End, advance and Start next season
  reach, so standings, stats and the team's full play-by-play come out as from the Central (FR-004).
  The quick sim of the Central's no-live flow is avoided because it keeps only scoring plays.
- **Alternatives**: calling the Server Actions themselves (they act as the session's player, not
  as an admin on someone else's career); the quick sim (no full play-by-play).

## D2. The "being fast-forwarded" mark

- **Decision**: a nullable `fast_forward` jsonb column on `careers`:
  `{ adminUserId, target, fromYear, fromWeek, startedAt, touchedAt }`. A career is held while the
  mark exists and `touchedAt` is less than `FAST_FORWARD_LAPSE_MS` (3 minutes) old. Taking it is a
  conditional update (`fast_forward is null or touchedAt is stale`), each step refreshes
  `touchedAt`, the end clears it.
- **Rationale**: one column, no new table; the conditional update makes a second admin's start fail
  (FR-011); a stale mark frees the career without anyone acting (FR-007, SC-005). The lapse is well
  above a step's duration (D5) and short enough for an abandoned run.
- **Alternatives**: a `career_fast_forwards` table (more code for one row per career); a boolean
  (cannot lapse or tell who holds it).
- **Migration**: one nullable column, so the release still running reads and writes careers as
  before (`docs/DATABASE_MIGRATIONS.md`).

## D3. Refusing the owner

- **Decision**: `readActiveCareer` also reads the mark and returns `fastForwarding: boolean`
  (computed with the lapse). `playerAction` refuses with the new failure `career_busy` before
  running any change of a held career. `requirePlayer` sends the owner of a held career to a new
  `/play/updating` screen ("Your career is being updated"), which reloads to the Central once the
  mark is gone.
- **Rationale**: every game action passes through `playerAction`, every game page through
  `requirePlayer`/`requireTeamPlayer`; one check in each covers FR-006 with no per-action edits.
- **Alternatives**: checks in each action (many edits, easy to miss one).

## D4. Admin page and actions

- **Decision**: `/admin/careers` lists active careers (owner username, admin badge, team, season
  year, stage, week, held or not). `/admin/careers/[careerId]` shows the career and the run panel.
  Three admin actions (contracts/adminFastForward.md): `startFastForward` (checks target, takes the
  mark, requires `confirmOwner` for a non-admin owner), `fastForwardStep` (one week, refreshes the
  mark, ends the run at the target or on failure), `cancelFastForward`. The panel loops on
  `fastForwardStep` from the browser, one call at a time, and lists each week as it closes.
- **Rationale**: one week per server call (FR-005); the loop in the browser is the pattern the
  "simulate the rest" shortcut already uses.

## D5. Time per step

- **Decision**: measure `fastForwardWeek` in the league test on a PGlite career (regular week,
  bye, playoff week, offseason) and record it in the plan; the action logs its time like
  `[game-action]`. Known parts: kickoff p50 0.9 s, Sim to End 4.0 s in production (specs/085);
  the offseason targets under 5 s (specs/012).
- **Rationale**: SC-003 asks a step under a third of the 300 s limit; the parts add up to seconds.

## D6. The admin event

- **Decision**: `admin_career_fast_forwarded` (server) sent once per run when it ends, through
  `captureServerEvent` with the admin as the person (`admin: true`). Abandoned runs are recorded
  by the next start on that career, which finds the stale mark and sends the event for it.
  Declared `offDashboard` (dashboards filter admins out). The owner's own events (`week_advanced`,
  `season_started`, `game_started`, `game_finished`) are not sent for fast-forwarded weeks, so the
  player funnels count only real play.
- **Rationale**: owner's choice (no audit table); keeps player metrics honest.

## D7. Test career

- **Decision**: a career whose owner is in `admins` runs without confirmation; any other career
  needs `confirmOwner` equal to the owner's username, typed by the admin.
- **Rationale**: owner's choice; typing the name is the explicit confirmation FR-009 asks.
