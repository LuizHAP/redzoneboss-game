# Function Map: from the Express routes to Server Components and Server Actions

The routes the game's screens call at main `12f9e854` (found in `packages/website/game`,
`packages/website/lib` and `packages/website/components`) and what replaces each in delivery 2
(research D2, D9, D10). Reads become data-access queries a page's Server Component calls
(`game/server/data/<domain>/<query>.ts`); changes become Server Actions the screen calls
(`game/server/actions/<domain>/<action>.ts`). Every query and action starts from the verified
player; none takes a user id from the screen. Names are proposals for delivery 2's own spec.

## Reads: the page loads them

| Page (`app/play/...`)       | Today (`/api/...` on the Express)                                                                                                                                                                          | Query                                                                                                                                                                             |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `franchise`                 | `GET /franchises`, `/franchises/:id`, `/franchises/:id/stadium`, `/stadiums`, `/stadiums/:id`                                                                                                              | `league/listFranchises`, `league/getFranchise`, `league/listStadiums`                                                                                                             |
| `dashboard` (Central)       | `GET /hub/:teamId`, `/schedule/season/current`, `/seasons/current`, `/player-stats/leaders/:seasonId`                                                                                                      | `hub/getHubSnapshot` (the player's team), `season/getCurrentSeason`, `stats/getLeaders`                                                                                           |
| `roster`                    | `GET /rosters/:teamId`, `/franchises/:id/roster`                                                                                                                                                           | `roster/getRoster` (the player's team)                                                                                                                                            |
| `schedule`                  | `GET /schedule/week/:week`                                                                                                                                                                                 | `schedule/getWeek` (week from `searchParams`)                                                                                                                                     |
| `standings`                 | `GET /standings`, `/standings/rankings`, `/standings/players/stats`, `/standings/games`, `/standings/team/:id/stats`, `/standings/team/:id/games`, `/standings/compare/:a/:b`, `/standings/game/:id/plays` | `standings/getStandings`, `getRankings`, `getPlayerStats`, `getGames`, `getTeamStats`, `getTeamGames`, `compareTeams`, `games/getPlays` (team and comparison from `searchParams`) |
| `game/[gameId]`             | `GET /games/:id`, `/games/:id/details`, `/standings/team/:id/record`                                                                                                                                       | `games/getGame` (with the saved live state, D4), `games/getGameDetails`, `standings/getTeamRecord`                                                                                |
| `profile`                   | `GET /users/:userId/profile`, `/users/:userId/settings`                                                                                                                                                    | `me/getProfile`, `me/getSettings`                                                                                                                                                 |
| the shell (layout)          | `GET /users/:userId/team`, `/users/:userId/onboarding`                                                                                                                                                     | `me/getTeam`, `me/getOnboarding`                                                                                                                                                  |
| season admin on the Central | `GET /schedule/playoffs/seeding`, `/schedule/playoffs/bracket`                                                                                                                                             | `season/getPlayoffSeeding`, `season/getPlayoffBracket`                                                                                                                            |

## Changes: Server Actions

| Today                                                                                                  | Action                                                                                            | Revalidates                          |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `POST`/`PUT /users/:userId/team`, `DELETE /users/:userId/team`                                         | `me/chooseTeam`, `me/leaveTeam`                                                                   | the shell, `dashboard`               |
| `PUT /users/:userId/profile`, `/users/:userId/settings`                                                | `me/updateProfile`, `me/updateSettings`                                                           | `profile`                            |
| `PUT /users/:userId/onboarding`, `POST /users/:userId/onboarding/complete`                             | `me/updateOnboarding`, `me/completeOnboarding`                                                    | the shell                            |
| `PUT /rosters/:teamId/players/:playerId/status`                                                        | `roster/setPlayerStatus` (the player's team only)                                                 | `roster`                             |
| `POST /simulation/game/:id/kickoff`                                                                    | `games/kickoff`                                                                                   | — (the live screen holds its state)  |
| `POST /simulation/game/:id/play`                                                                       | `games/playSnap` (takes the play number it expects, D4)                                           | —                                    |
| `POST /simulation/game/:id/finish`                                                                     | `games/finishGame`                                                                                | `game/[gameId]`, `dashboard`         |
| `POST /schedule/game/:id/simulate`                                                                     | `games/simulateGame`                                                                              | `dashboard`, `schedule`              |
| `POST /schedule/advance-week`                                                                          | `season/advanceWeek`                                                                              | `dashboard`, `schedule`, `standings` |
| `POST /schedule/generate`, `/schedule/season`, `/schedule/reset-season`, `/schedule/playoffs/generate` | `season/generateSchedule`, `season/createSeason`, `season/resetSeason`, `season/generatePlayoffs` | `dashboard`, `schedule`              |

## Removed with their callers

| Today                                                              | Why                                                                                                                                                                   |
| ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /health`, `/health/live`, `/health/ready`                     | no separate server to check; the page itself answers                                                                                                                  |
| `POST /users/sync`                                                 | the `handle_new_user` trigger creates the user row; the session names the player (D9)                                                                                 |
| `POST /schedule/game/:id/reset`                                    | a game opens where it stopped (D4); the reset is RED-71's cause                                                                                                       |
| `POST /schedule/week/:week/start-background-simulation`, `pause-…` | no timers (D6)                                                                                                                                                        |
| `POST /schedule/week/:week/accelerate-background-simulation`       | `finishBackgroundGames` calls it to finish the week's other games before the week advances; with D6 they are already played, and `season/advanceWeek` closes the week |

## Left behind (no screen calls them; removed with the Express in RED-32)

`/game-settings/*`, `/ovr/*`, `/player-development/*`, `/player-stats/:playerId/:seasonId`,
`/player-stats/update`, `/batch-update`, `/recalculate/:seasonId`, `/simulation/game/:id`,
`/simulation/week`, `/simulation/games`, `/simulation/preview/:id`, `/simulation/recalculate-stats`,
`/schedule/current`, `PUT /schedule/season/current`, `/schedule/week/:week/live-status*`,
`/schedule/team/:teamId`, `/schedule/game/:id/save-live-result`,
`/schedule/week/:week/simulate-background`, `stop-…`, `resume-background-simulation`,
`/rosters/free-agents`, `/rosters/:teamId/lineup`, `/salary-cap`, `/transactions/*` (back with
RED-17's screens), `POST /users`, `GET /users/:userId`.
