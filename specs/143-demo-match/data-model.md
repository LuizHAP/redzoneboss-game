# Data Model: Playable Demo Match With No Sign-up

A demo has no table, no row and no cache on the server. What follows is the state the browser
holds, the bounds of what it may send, the two committed files, the one flag row and the counters
in memory. `W/` is `packages/website/`, `G/` is `packages/website/game/`, `L/` is
`packages/league/src/services/`.

## 1. Demo game (the browser's registry entry)

Held by `G/lib/demoGame/demoGames.ts` from the moment `startDemo` answers until the demo screen
unmounts. Lost on a reload (the spec's "nothing was saved").

| Field          | Type                      | Notes                                                             |
| -------------- | ------------------------- | ----------------------------------------------------------------- |
| `gameId`       | `string`                  | `demo-<uuid>`, drawn by `startDemo`; the seed (R3)                |
| `situation`    | `Situation`               | the worker's state after the last answer; sent with every step    |
| `nextSnap`     | `number`                  | the snap number the next step carries                             |
| `gameState`    | `ServerGameState`         | the last answer's score and clock, for `readDemoGame`             |
| `nextDown`     | `ServerNextDown`          | the last answer's down, distance and spot                         |
| `plays`        | `SavedPlay[]`             | every play and follow-up the browser was told, for `readDemoGame` |
| `homeTeamId`   | `string`                  | `team-kc`, to map a play's side to a team id                      |
| `awayTeamId`   | `string`                  | `team-phi`                                                        |
| `how`          | `'played' \| 'simulated'` | `simulated` once `askDemoFinish` ran                              |
| `finishedSent` | `boolean`                 | `demo_finished` was sent for this game                            |

`Situation` is the existing type of `L/backgroundGameSimulation/liveGameStore/types.ts`.

## 2. The situation the browser sends (bounds)

`demoSituationSchema` (`L/demoGame/demoSituationSchema.ts`) parses every step's `situation`. It keeps
the fields of `situationSchema` and bounds them (R4). A value outside a bound is `invalid_input`.

| Field                                                 | Bound                                       |
| ----------------------------------------------------- | ------------------------------------------- |
| `quarter`                                             | exactly 1                                   |
| `isOvertime`, the two `...InOT` flags                 | exactly `false`; `overtimeNumber` exactly 0 |
| `timeRemaining`                                       | integer 0 to 900                            |
| `down`                                                | integer 1 to 4                              |
| `distance`                                            | integer 1 to 100                            |
| `yardLine`                                            | integer 0 to 100                            |
| `homeScore`, `awayScore`                              | integer 0 to 200                            |
| `homeByQuarter`, `awayByQuarter`                      | at most 5 integers 0 to 200                 |
| `homeTimeouts`, `awayTimeouts`                        | integer 0 to 3                              |
| `playCount`                                           | integer 0 to `DEMO_MAX_SNAPS` (120)         |
| `possession`, `secondHalfReceiver`, `lastScoringTeam` | `home` or `away`                            |
| `lastPlayDescription`                                 | at most 600 characters                      |
| `playersWithStats`                                    | at most 120 ids of at most 64 characters    |
| `homeStats`, `awayStats`                              | each number an integer -100000 to 100000    |
| `modifiers`, `lastHighlight`                          | objects of at most 8 KB serialised          |
| `overtimeState`, `injuries`, `seedVariation`          | absent (dropped if sent)                    |
| `isCompleted`                                         | any boolean; `true` is answered `game_over` |

The step's own fields: `gameId` matches `^demo-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`;
`snap` is an integer 0 to `DEMO_MAX_SNAPS`. `contracts/demoActions.md` lists the inputs.

## 3. The demo teams file

`G/server/demo/data/demoTeams.json`, written by `yarn db:demo-match`, read on the server by
`demoTeamsData.ts` and passed to the client screen as props (never imported by a client file).

```ts
interface DemoTeamsFile {
  homeTeam: TeamInfo; // id 'team-kc', name and city 'Kansas City', abbreviation 'KCY', DB colors, no logoUrl
  awayTeam: TeamInfo; // id 'team-phi', name and city 'Philadelphia', abbreviation 'PHL', DB colors, no logoUrl
  stadium: { id: string; name: string; city: string }; // 'stadium-kc', 'Heartland Field', 'Kansas City'
}
```

`TeamInfo` is `G/lib/gamePlay/types.ts`; `standings` is absent (a demo has none).

## 4. The demo rosters file

`G/server/demo/data/demoRosters.json` is the `LiveRosters` of `L/backgroundGameSimulation/
liveGameStore/types.ts`, as `rostersOf` writes it for a game of `team-kc` at home against
`team-phi`: `homeQB`, `awayQB`, `homeRBs`, `awayRBs`, `homeWRs`, `awayWRs`,
`homeTeamAbbreviation`, `awayTeamAbbreviation`, `playerNames`, `playerOVRs`, `sharedHomeRoster`,
`sharedAwayRoster`, `drawInjuries` (false) and `startingIds`. `calibration` is absent: the facade
sets `DEFAULT_CALIBRATION`. Inside both squads `teamName`, `teamCity` and `teamAbbreviation` are the
city-only values of section 3 and `teamLogoUrl` is absent.

`demoRostersSchema` (`L/demoGame/demoRostersSchema.ts`) is strict (an unknown key is a failure) and
its keys are the keys `rostersOf` writes; `G/server/demo/demoRosters.test.ts` (R20) compares them
and parses the committed file.

## 5. The `demo` flag

One row in `feature_flags` (`key` text primary key, `enabled` boolean, `updated_at`):
`('demo', false)`, inserted by `supabase/migrations/<ts>_demo_feature_flag.sql` with `ON CONFLICT
("key") DO NOTHING`. Read by `W/lib/demoAvailability.ts`; switched in `/admin/flags`. The `game` row
is not touched.

## 6. Limit counters

In memory per server instance, in `G/server/demo/demoLimits.ts`, lost on a restart.

| Counter | Key         | Value                  | Window | Refusal                                         |
| ------- | ----------- | ---------------------- | ------ | ----------------------------------------------- |
| starts  | the address | `{ count, resetTime }` | 1 hour | the 11th start (`DEMO_STARTS_PER_ADDRESS` = 10) |
| snaps   | the address | `{ count, resetTime }` | 1 hour | `DEMO_SNAPS_PER_ADDRESS` (600) used up          |

The cap per demo, `DEMO_MAX_SNAPS` (120) in `L/demoGame/demoGameLimits.ts`, is read from the
situation's `playCount` and the step's `snap`, not stored. `DEMO_QUARTER_SNAPS_P99` (60) records
the measured length of a quarter (R19).

## 7. Events

Three browser events and no table: `demo_started` (no properties), `demo_finished`
(`home_score`, `away_score`, `how`), `demo_signup_clicked` (no properties). `contracts/events.md`.

## State transitions of one demo

```text
page opens (flag open, or an admin)
  -> startDemo ok           registry begins; demo_started
  -> coin toss, client only
  -> demoKickoff            situation: kicked off, nextSnap 1
  -> demoSnap x n           situation changes; playCount grows; 4th downs wait for the visitor
  -> demoSnap or demoFinish isCompleted true, quarter 1, 0:00 (a tie stays a tie)
  -> final shows            demo_finished once; invite; "Jogar de novo" reloads the page
```
