# Contract: league services, pure functions, repositories, test helpers

`L/` is `packages/league/src/`. Services take `db: Database` first and run one transaction per
write, the account's lock first and the group's second (RED-132's order), so two writes of one
league and one account cannot deadlock. A refusal is a **returned value**, so the transaction
commits and an attempt row (a wrong code) stays.

## Services (`L/services/leagues/`)

| Service                 | Signature                                                                          | Returns                                                                                                                        |
| ----------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `createLeague`          | `(db, { userId, name, deadlineMinutes, timeZone, teamId, admin, usernameChosen })` | `{ status: 'created', group, leagueId } \| { status: 'refused', reason }`                                                      |
| `takeClub`              | `(db, { userId, groupId, teamId, admin, usernameChosen })`                         | `{ status: 'taken', humans } \| { status: 'refused', reason }`                                                                 |
| `startLeague`           | `(db, { ownerId, groupId }, now?)`                                                 | `{ status: 'started', humans, deadlineAt } \| { status: 'refused', reason }`                                                   |
| `setReady`              | `(db, { userId, groupId, week, ready, confirmPlay }, deps)`                        | `{ status: 'set', ready, ownGamePlayed: boolean } \| { status: 'needs_confirmation' } \| { status: 'refused', reason }`        |
| `closeLeagueWeek`       | `(db, { leagueId, via, now? }, deps)`                                              | `{ status: 'closed', week, nextWeek, aiTeamIds, completed } \| { status: 'already_closed' \| 'in_progress' \| 'not_running' }` |
| `closeDueLeagues`       | `(db, now, deps)`                                                                  | `{ closed: number, pending: number }`                                                                                          |
| `closeLeagueIfAllReady` | `(db, { leagueId }, deps)`                                                         | what `closeLeagueWeek` returns, or `{ status: 'waiting' }`                                                                     |
| `releaseLeagueSeat`     | `(tx, { groupId, userId })`                                                        | `{ released: boolean, worldDeleted: boolean }`                                                                                 |
| `deleteLeagueWorld`     | `(tx, leagueId)`                                                                   | `{ deleted: boolean }`                                                                                                         |
| `switchWorld`           | `(db, { userId, world })`                                                          | `{ status: 'switched', world } \| { status: 'refused', reason: 'not_found' \| 'no_solo_career' }`                              |
| `loadLeaguePage`        | `(db, { userId, groupId })`                                                        | `LeagueView \| null` (null: unknown, not a member, removed)                                                                    |
| `loadLeagueWeek`        | `(db, { userId, leagueId }, now?)`                                                 | `LeagueWeekView`                                                                                                               |

`deps` (`LeagueCloseDeps`, `types.ts`) are what only the website can build:
`{ weekPlayer: WeekGamePlayer, finishLiveGame(gameId): Promise<void>, simulateQuick(gameId): Promise<void> }`;
`G/server/league/leagueWeekClose.ts` builds them from `liveGameFacade()` and `simulateGameQuick`.
The services stay testable on PGlite with the test week player (`weekPlayerForTest`).

`closeLeagueWeek`'s order (R5): read the league and its season; `not_running` unless `running`;
claim (`league_week_closes`); finish each human's `in_progress` game; compute `aiTeamIds`
(seats not ready and not out of the playoffs, whose game is not final and who have one); if the
season's week still equals the claimed week, `advanceSeasonWeek(db, { seasonId, week, weekPlayer,
playRemaining: true })`; write `closed_at`, `humans`, `humans_ready`, `ai_team_ids`; set the league's
`week_opened_at` and `deadline_at` (`nextDeadline`), or `status = 'complete'` and `completed_at`
when the season completed; then, up to `LEAGUE_CHAINED_CLOSES`, close again while no human is waited
for and a seat exists.

## Pure functions (`L/domains/leagues/`)

| Function                                                                           | Does                                                                                                         |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `nextDeadline({ openedAt, minutesOfDay, timeZone })`                               | the first instant at least `LEAGUE_MIN_WEEK_HOURS` after `openedAt` whose local time is `minutesOfDay` (R11) |
| `humansWaiting(seats, season, finishes)`                                           | the seats the open week waits for (R10)                                                                      |
| `isOutOfPlayoffs(seasonStatus, seed, finish)`                                      | the playoff rule, used by `humansWaiting` and the view                                                       |
| `S/utils/deadlineTime.ts`: `parseDeadlineTime`, `formatDeadlineTime`, `isTimeZone` | the wire format `HH:MM` and the zone check                                                                   |

## Repositories (`L/repositories/leagues/`)

| File                 | Functions                                                                                                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `leagueRows.ts`      | `insertLeague`, `selectLeagueByGroup`, `selectLeagueForUpdate`, `updateLeagueStatus`, `setWeekWindow`, `selectDueLeagues`, `deleteLeague`                                   |
| `leagueSeatRows.ts`  | `insertSeat` (returns null on the club's or the account's unique violation), `selectSeats`, `selectSeatOf`, `setReadyWeek`, `setPlaying`, `deleteSeat`, `countSeats`        |
| `leagueCloseRows.ts` | `claimClose` (insert, or re-claim an expired lease), `finishClose`, `selectLastClose`                                                                                       |
| `readHumanTeams.ts`  | `readHumanTeams(db, seasonId): string[]`: the seat clubs of the season's league, `[]` for a solo career (used by `decideWeekGames`, `removeOtherGamesPlays`, the standings) |

## Existing services that change (R3, R4, R8, R9)

| File                                                                  | Change                                                                                                                                  | Behavior for a solo career |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `career/startCareer.ts` + new `career/createWorldRows.ts`             | the inserts of the world move to `createWorldRows(tx, { careerId, seasonId, owner })`                                                   | identical                  |
| `career/deleteCareers.ts` + new `careerDeletion/deleteCareerScope.ts` | everything after `readCareerScope` moves                                                                                                | identical                  |
| `groups/createGroup.ts`                                               | `createGroupIn(tx, input, deps)` extracted                                                                                              | identical                  |
| `groups/joinGroup.ts`                                                 | refuses `already_in_league`                                                                                                             | a plain group: identical   |
| `groups/leaveGroup.ts`, `removeMember.ts`                             | `releaseLeagueSeat` first; `deleteLeagueWorld` before `deleteGroup`                                                                     | a plain group: identical   |
| `season/advanceSeasonWeek.ts`                                         | reads `readWorldKind`; the per-career steps move to `closeWeekCareerSteps.ts`; a league runs `closeWeekLeagueSteps.ts`; `playRemaining` | identical                  |
| `season/removeOtherGamesPlays.ts`                                     | keeps the plays of games with any of several clubs                                                                                      | one club: identical        |
| `backgroundGameSimulation/decideWeekGames/decideWeekGames.ts`         | optional `skipTeamIds`                                                                                                                  | `[]`: identical            |
| `hub/hubSnapshotService.ts`                                           | the six one-coach blocks are `null` for a league world                                                                                  | identical                  |
| `news/generateWeekNews.ts`                                            | `yourTeamId` is `null` for a league world                                                                                               | identical                  |
| `ranking/recordWeekPoints.ts`                                         | returns `{ points: null }` for a league world; the nullable `userId` is narrowed                                                        | identical                  |

Every "identical" is a stated test: the existing tests of the file pass unchanged before any
league test is added.

## Test helpers

`L/testing/leagueForTest.ts`: `leagueForTest(db, { ownerId, name?, seats?: [{ userId, teamId }] })`
inserts a group (through `groupForTest`), a `leagues` row and seats directly, never through the
services under test; `startedLeagueForTest(db, ...)` also builds the world through
`startLeagueWorld` (the one service reused, covered by its own test); `playHumanGameForTest(db,
gameId)` marks a game final with a score. `G/server/testing/` gets `leaguePlayerForTest(db, ...)`
(a verified player whose active world is a league).
