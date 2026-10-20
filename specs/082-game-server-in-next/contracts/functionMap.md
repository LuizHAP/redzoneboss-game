# Function Map: the Express calls the screens make, and what replaces each

Read at main `d5cd7220` (2026-10-17). It updates `specs/018-backend-in-production/contracts/functionMap.md`
with what RED-81 changed (the live game's snap numbers and state read, the timer routes and the reset
gone) and what RED-18's map missed (the player details modal's OVR reads, start season from the
Central). The pull request each moves in is D1's: **1** the player's own data, **2** the league
screens, **3** the live game.

Reads are queries in `game/server/data/<domain>/<query>.ts` that the page calls; changes are actions in
`game/server/actions/<domain>/<action>.ts` with the result shape of research D6. None takes the
player's user id or team id from the screen.

## The player's own data (PR 1)

| Today                                                                      | Replaced by                                                                                 |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `POST /users/sync` (`auth.tsx`, five call sites)                           | removed: the sign-up trigger creates the row; the session names the player                  |
| `GET /users/:id/team` (`franchise.tsx`)                                    | `me/getMyTeam`, read by `app/play/layout.tsx` and handed to the shell                       |
| `POST`/`PUT /users/:id/team` (`franchise.tsx`, `selectFranchise`)          | action `me/chooseTeam` `{ teamId }`                                                         |
| `DELETE /users/:id/team` (`franchise.tsx`, Change Team)                    | action `me/leaveTeam`                                                                       |
| `GET /franchises`, `/franchises/:id`, `/franchises/:id/roster` (franchise) | `league/listFranchises`; the team modal: `league/getFranchise`, `league/getFranchiseRoster` |
| `GET /users/:id/profile`; `POST /users` on a 404 (profile)                 | `me/getProfile` (no create: the row exists)                                                 |
| `PUT /users/:id/profile`, `PUT /users/:id/settings`                        | actions `me/updateProfile`, `me/updateSettings`                                             |
| `PUT /users/:id/onboarding` (profile's "reset tutorial")                   | action `me/resetTutorial`                                                                   |

`GET /users/:id/onboarding` and `POST /users/:id/onboarding/complete` have no live caller (the tutorial
is off); they leave with the Express.

## The league screens (PR 2)

Corrections read on 2026-10-18, when PR 2 started: the Central reads only `/hub` (its start
season, reset season and advance are the changes below); `/schedule/season/current` is read by the
schedule, the player performance tab and the live game (PR 3). "Generate" playoffs is the schedule
screen's playoff bracket button, not a Central tool. The advance flow is also the live game's
"Continue to Next Week" (`usePostGameAdvance`), which first reads `GET /games/:id` (PR 3).
The standings screen fetched `/standings/players/stats`, but its Players tab shows only the stat
leaders (`PlayerPerformance` ignores that list), so the list has no query. The standings page reads
only the open tab; the link carries the tab, the team, its open game, the games' status, week and
page, and the two compared teams (`game/navigation/standingsSearchParams.ts`).

| Page                      | Today                                                                                                                                                                                                                                                             | Replaced by                                                                                                                                                                                                               |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dashboard` (the Central) | `GET /hub/:teamId` (`careerProvider`, `hqPage`), `/schedule/season/current`                                                                                                                                                                                       | `hub/getHub` (the player's team), `season/getCurrentSeason`                                                                                                                                                               |
| `roster`                  | `GET /rosters/:teamId`                                                                                                                                                                                                                                            | `roster/getRoster` (the player's team)                                                                                                                                                                                    |
| `roster`, player modal    | `GET /ovr/player/:id`, `POST /ovr/development/predict`, `POST /ovr/development/potential`                                                                                                                                                                         | action `roster/readPlayerDevelopment` (on demand, research D6)                                                                                                                                                            |
| `schedule`                | `GET /schedule/season/current`, `/schedule/week/:n?seasonId=`, `/schedule/playoffs/seeding`, `/schedule/playoffs/bracket`                                                                                                                                         | `season/getCurrentSeason`, `schedule/getWeek` (`?week=`), `season/getPlayoffSeeding`, `season/getPlayoffBracket`                                                                                                          |
| `standings`               | `GET /standings`, `/standings/rankings`, `/seasons/current`, `/standings/players/stats`, `/standings/games`, `/standings/team/:id/stats`, `/standings/team/:id/games`, `/standings/compare/:a/:b`, `/standings/game/:id/plays`, `/player-stats/leaders/:seasonId` | `standings/getStandings`, `getRankings`, `getGames`, `getTeamStats`, `getTeamGames`, `compareTeams`, `games/getPlays`, `stats/getLeaders`, `season/getCurrentSeason` (tab, team, comparison and page from `searchParams`) |

| Today                                                                                                    | Action                                       | Who may call it             |
| -------------------------------------------------------------------------------------------------------- | -------------------------------------------- | --------------------------- |
| `PUT /rosters/:teamId/players/:playerId/status`                                                          | `roster/setPlayerStatus` (the player's team) | every player                |
| `POST /schedule/game/:id/simulate` (per game, from the advance flow)                                     | `games/simulateGame`                         | every player (until RED-11) |
| `POST /schedule/advance-week`                                                                            | `season/advanceWeek` `{ week }`              | every player (until RED-11) |
| `POST /schedule/season` + `POST /schedule/generate` (Central's start season, schedule's "Create season") | `season/createSeason`                        | development only (FR-018)   |
| `POST /schedule/reset-season`                                                                            | `season/resetSeason`                         | development only            |
| `POST /schedule/playoffs/generate`                                                                       | `season/generatePlayoffs`                    | development only            |

## The live game (PR 3)

| Today                                                                                                       | Replaced by                                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `GET /games/:id`, `/franchises/:home`, `/franchises/:away`, `/standings/team/:id/record` (`liveGameScreen`) | `games/getGamePage`: the game, both teams and records, read by `app/play/game/[gameId]/page.tsx` |
| `GET /schedule/season/current`, `/games/:id`, `/schedule/week/:n` (`loadGameInitialization`)                | the same page read: the week's games come with it                                                |
| `GET /simulation/game/:id/state` (reopening, a stale snap)                                                  | `games/getLiveState` in the page read; action `games/readLiveState` after a stale snap           |
| `GET /games/:id/details` (a finished game)                                                                  | `games/getGameDetails` in the page read                                                          |
| `POST /simulation/game/:id/kickoff` `{ receivingTeam, snap }`                                               | action `games/kickoff`                                                                           |
| `POST /simulation/game/:id/play` `{ playType, tacticalDecision, snap }`                                     | action `games/playSnap`                                                                          |
| `POST /simulation/game/:id/finish`                                                                          | action `games/finishGame`                                                                        |

The live game's actions act only on a game of the player's team (until RED-11 every player shares the
league; the check is that the game exists and is the team's), keep RED-81's answers (`nextSnap`,
`stale_snap` with the current number) and reload the page once after a deploy (research D12).

Corrections read on 2026-10-18, building PR 3: the saved state and the finished game's box score
are part of `games/getGamePage` (the facade's `readLiveGame` and the league's `loadGameBoxScore`),
not queries of their own; the box score after Sim to End comes with `games/finishGame`'s answer
instead of a second read. The page reads the week of the game itself, where the screen read the
season's current week. The advance after a live game no longer reads `GET /games/:id` and
`/schedule/week/:n`: the game's kickoff decided the week's other games, so its page closes its own
week (`season/advanceWeek`) with none to play.

## Not moved (no screen calls them; they leave with the Express in RED-32)

The routes RED-18's map lists as left behind, plus `GET /health*`, `GET /users/:id/onboarding`,
`POST /users/:id/onboarding/complete`, `POST /users`, `GET /standings/players/stats`, and the OVR
routes (every fetch in `ovrService.ts` has no caller once the modal reads through
`roster/readPlayerDevelopment`; its types are still imported).
