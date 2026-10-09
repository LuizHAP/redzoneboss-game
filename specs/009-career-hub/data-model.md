# Data Model: Career Bar and HQ

RED-9 adds no table and no migration. Everything is read from the existing tables. The new shapes
are response types, shared by the backend and the frontend in `packages/shared/src/types/hub.ts`,
plus one input change to `POST /api/schedule/advance-week`.

## Source tables (read only)

| Table           | Used for                                                                          |
| --------------- | --------------------------------------------------------------------------------- |
| `teams`         | identity, colors, logo, conference, division, stadium id                          |
| `stadiums`      | stadium name and capacity                                                         |
| `seasons`       | id, year, status (phase), total weeks                                             |
| `game_settings` | the current season id (through `resolveCurrentSeasonId`)                          |
| `games`         | every game of the season: week, teams, status, scores, date                       |
| `team_stats`    | wins, losses, ties, points for and against, per team and season                   |
| `players`       | the user's and the opponent's rosters: position, number, overall, salary, starter |
| `league_rules`  | the salary cap                                                                    |

`seasons.current_week` is not read by the hub. The current week is computed from `games` (R2).

## HubSnapshot

Everything HQ and the career bar show, at one moment. It is returned by `GET /api/hub/:teamId`.

| Field       | Type                  | Rule                                                                        | FR             |
| ----------- | --------------------- | --------------------------------------------------------------------------- | -------------- |
| `team`      | `HubTeam`             | the requested team                                                          | FR-002, FR-007 |
| `season`    | `HubSeason \| null`   | the current season (`resolveCurrentSeasonId`); `null` when none exists      | FR-021         |
| `record`    | `HubRecord`           | the team's `team_stats` row, zeros when missing, plus its division position | FR-002, FR-007 |
| `weekCard`  | `HubWeekCard \| null` | `null` when `season` is `null`                                              | FR-009         |
| `weekGames` | `HubGame[]`           | every game of the current week, by date, then home team abbreviation        | FR-013         |
| `results`   | `HubGame[]`           | the team's `completed` games, newest week first, at most 5                  | FR-014, FR-016 |
| `upcoming`  | `HubGame[]`           | the team's games whose status is not `completed`, by week, at most 5        | FR-016         |
| `division`  | `HubStandingRow[]`    | the four teams of the team's division, in the Standings screen's order      | FR-015         |
| `roster`    | `HubRoster`           | all of the team's players and the league cap                                | FR-008         |

With `season: null`, the lists are empty and `record` is zeros. HQ shows the no-season state.

## HubTeamSummary

The identity of a team wherever HQ shows one.

| Field            | Type             | Notes                                     |
| ---------------- | ---------------- | ----------------------------------------- |
| `id`             | `string`         | `team-gb`                                 |
| `city`           | `string`         |                                           |
| `name`           | `string`         |                                           |
| `abbreviation`   | `string`         | used by the mark when `logoUrl` is `null` |
| `primaryColor`   | `string`         | hex                                       |
| `secondaryColor` | `string`         | hex                                       |
| `logoUrl`        | `string \| null` | `null` in the reference data today        |

## HubTeam

`HubTeamSummary` plus:

| Field        | Type                                         | Notes                         |
| ------------ | -------------------------------------------- | ----------------------------- |
| `conference` | `'AFC' \| 'NFC'`                             |                               |
| `division`   | `'North' \| 'South' \| 'East' \| 'West'`     |                               |
| `stadium`    | `{ name: string; capacity: number } \| null` | `null` when the team has none |

## HubSeason

| Field         | Type                                                                  | Rule                                   |
| ------------- | --------------------------------------------------------------------- | -------------------------------------- |
| `id`          | `string`                                                              |                                        |
| `year`        | `number`                                                              |                                        |
| `status`      | `'upcoming' \| 'preseason' \| 'regular' \| 'playoffs' \| 'completed'` | the bar maps it to a phase label (R10) |
| `currentWeek` | `number`                                                              | `findCurrentWeek` over the season (R2) |
| `totalWeeks`  | `number`                                                              | `seasons.total_weeks`                  |

## HubRecord

| Field              | Type             | Rule                                                          |
| ------------------ | ---------------- | ------------------------------------------------------------- |
| `wins`             | `number`         | `team_stats`, 0 when the row is missing                       |
| `losses`           | `number`         | same                                                          |
| `ties`             | `number`         | same                                                          |
| `pointsFor`        | `number`         | same                                                          |
| `pointsAgainst`    | `number`         | same                                                          |
| `divisionPosition` | `number \| null` | 1 to 4, the team's place in `division`; `null` with no season |

## HubGame

| Field           | Type                                                         | Notes                                      |
| --------------- | ------------------------------------------------------------ | ------------------------------------------ |
| `id`            | `string`                                                     | the id the live game route takes           |
| `week`          | `number`                                                     | 18 and later are playoff rounds            |
| `status`        | `'scheduled' \| 'in_progress' \| 'completed' \| 'postponed'` | shown as Scheduled, Live, Final, Postponed |
| `scheduledDate` | `string`                                                     | ISO date as stored                         |
| `home`          | `HubGameSide`                                                |                                            |
| `away`          | `HubGameSide`                                                |                                            |

`HubGameSide` is `{ team: HubTeamSummary; record: { wins; losses; ties }; score: number }`. The
record comes from the same `team_stats` rows as the division table, so every record on HQ agrees
(SC-004). The score is the stored score, 0 before kickoff.

## HubWeekCard

| Field      | Type                                                   | Rule                                                                           |
| ---------- | ------------------------------------------------------ | ------------------------------------------------------------------------------ |
| `state`    | `'gameDay' \| 'inProgress' \| 'weekDone' \| 'noGames'` | the table in research R3                                                       |
| `game`     | `HubGame \| null`                                      | the team's game in the current week; `null` in a bye                           |
| `nextGame` | `HubGame \| null`                                      | the team's earliest unfinished game after the current week                     |
| `strength` | `{ home: number; away: number } \| null`               | lineup strength of `game`'s two teams (R7); only in `gameDay` and `inProgress` |

State transitions follow the games, not a stored flag:

```text
gameDay ──live game starts──▶ inProgress ──game ends──▶ weekDone ──advance (week N)──▶ gameDay of N+1
   ▲                                                       │                       └─▶ noGames (no game left)
   └──────────────── bye in week N ──▶ weekDone ───────────┘
```

## HubStandingRow

| Field               | Type             | Rule                                      |
| ------------------- | ---------------- | ----------------------------------------- |
| `team`              | `HubTeamSummary` |                                           |
| `wins`              | `number`         | `team_stats`                              |
| `losses`            | `number`         | `team_stats`                              |
| `ties`              | `number`         | `team_stats`                              |
| `pointsFor`         | `number`         | `team_stats`                              |
| `pointsAgainst`     | `number`         | `team_stats`                              |
| `winPercentage`     | `number`         | `winPercentage()`, a tie counts half (R6) |
| `pointDifferential` | `number`         | `pointsFor - pointsAgainst`               |
| `position`          | `number`         | 1 to 4, after `divisionOrder` (R6)        |

## HubRoster

| Field            | Type             | Rule                                                               |
| ---------------- | ---------------- | ------------------------------------------------------------------ |
| `count`          | `number`         | all of the team's players                                          |
| `averageOverall` | `number`         | mean `overall_rating` of those players, rounded; 0 with no players |
| `topPlayers`     | `HubTopPlayer[]` | the three highest overall, ties by last name                       |
| `payroll`        | `number`         | sum of `salary` in dollars, the same sum `SalaryCapService` makes  |
| `salaryCap`      | `number`         | `league_rules.salary_cap` in dollars                               |

`HubTopPlayer` is `{ id; firstName; lastName; position; number; overall }`.

## Pure functions

| Function             | Location                                     | Input → output                                                     |
| -------------------- | -------------------------------------------- | ------------------------------------------------------------------ |
| `findCurrentWeek`    | `backend/src/domains/season/findCurrentWeek` | `{ week, status }[]` → week number (R2)                            |
| `buildWeekCard`      | `backend/src/domains/hub/buildWeekCard`      | team id, current week, the team's games, strengths → `HubWeekCard` |
| `lineupStrength`     | `backend/src/domains/hub/lineupStrength`     | a team's players → integer (R7)                                    |
| `summarizeRoster`    | `backend/src/domains/hub/summarizeRoster`    | players, cap → `HubRoster`                                         |
| `toHubGame`          | `backend/src/domains/hub/toHubGame`          | game row, teams by id, records by id → `HubGame`                   |
| `buildDivisionTable` | `backend/src/domains/hub/buildDivisionTable` | division standings → ordered `HubStandingRow[]`                    |
| `buildHubSnapshot`   | `backend/src/domains/hub/buildHubSnapshot`   | everything loaded → `HubSnapshot`                                  |
| `divisionOrder`      | `shared/src/utils/divisionOrder`             | comparator: wins desc, then point differential desc (R6)           |

## Advance-week input

`POST /api/schedule/advance-week` body:

| Field      | Type            | Rule                                                                                                                                         |
| ---------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `seasonId` | `string?`       | unchanged                                                                                                                                    |
| `week`     | `number?` (new) | positive integer, otherwise 400. When present, the week to close: 409 if any of its games is not `completed`; the season moves to `week + 1` |

Without `week`, the endpoint behaves as today (stored `current_week`, 409 only for `in_progress`
games).

## Frontend state

`CareerProvider` (`lib/career/`) holds:

| Field      | Type                                        | Notes                                               |
| ---------- | ------------------------------------------- | --------------------------------------------------- |
| `snapshot` | `HubSnapshot \| null`                       | the last loaded snapshot, kept while a reload runs  |
| `status`   | `'idle' \| 'loading' \| 'ready' \| 'error'` | `loading` only when there is no snapshot yet        |
| `error`    | `string \| null`                            | the message shown by the error state                |
| `reload`   | `() => Promise<void>`                       | Try again, after advancing, after starting a season |

The advance hook holds `isAdvancing`, `message` (the existing progress texts) and `failure`
(`string | null`). `isAdvancing` resets when the flow ends.
