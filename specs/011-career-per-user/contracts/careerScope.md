# Contract: What Each Server Entry Point Reads and Changes

Every page query and Server Action under `packages/website/game/server`, with the scope it must
have after this change (research D5). "Career season" is the season of the caller's active career;
"career game" is a game whose season belongs to that career (`careerGame`), anything else being
"not found" for a page and a refusal without writes for an action. Each row is covered by a test
that fails without the scope (FR-012, SC-005).

## Session

| Entry point         | After                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------- |
| `verifyPlayer`      | returns the active career `{ id, teamId, seasonId }` or null; `teamId` is the career's |
| `requireTeamPlayer` | requires an active career; without one, redirects to `/play/franchise` as today        |
| `playerAction`      | unchanged; the actions read the career from the verified player                        |

## Pages (`data/`)

| Query                                                                   | Scope after                                        |
| ----------------------------------------------------------------------- | -------------------------------------------------- |
| `hub/getHub` (`loadHubSnapshot`)                                        | career season; career roster                       |
| `me/getMyTeam`                                                          | the career's team                                  |
| `me/getProfile`                                                         | the caller's user row (unchanged)                  |
| `league/listFranchises`, `getFranchise`, `teamSummary`                  | shared teams (unchanged)                           |
| `league/getFranchiseRoster`                                             | base rosters (franchise choice, before a career)   |
| `roster/getRoster`                                                      | career roster                                      |
| `schedule/getWeek`, `readScheduleGames`                                 | career season                                      |
| `season/getCurrentSeason`, `getPlayoffBracket`, `getPlayoffSeeding`     | career season                                      |
| `standings/getStandings`, `getRankings`, `compareTeams`, `getTeamStats` | career season                                      |
| `standings/getGames`, `getTeamGames` (and its plays count)              | career season (today: no season filter)            |
| `stats/getLeaders`                                                      | career season; career roster for the player's team |
| `games/getGamePage`, `gameTeams`, `getPlays`                            | career game                                        |

## Changes (`actions/`)

| Action                                                     | Scope after                                                                          |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `me/chooseTeam`                                            | starts a career (`startCareer`) when the caller has none; refused with an active one |
| `me/leaveTeam`                                             | ends the active career, keeps its data                                               |
| `me/updateProfile`, `updateSettings`, `resetTutorial`      | the caller's user rows (unchanged)                                                   |
| `games/kickoff`, `playSnap`, `finishGame`, `readLiveState` | career game of the career's team, current week (FR-019 of 082)                       |
| `games/simulateGame`                                       | career game (today: any game id)                                                     |
| `roster/setPlayerStatus`, `teamPlayerRow`                  | the career's `career_players` row of a player on the career's team                   |
| `roster/readPlayerDevelopment`                             | shared player ratings (unchanged)                                                    |
| `season/advanceWeek`                                       | career season; afterwards deletes the other games' plays (D7)                        |
| `season/createSeason`, `resetSeason`, `generatePlayoffs`   | career season only (development tools)                                               |

## League functions the site calls with an explicit scope

`startCareer` (new), `endCareer` (new), `rosterOf(scope)` (new), `loadHubSnapshot`,
`advanceSeasonWeek`, `resetSeason`, `generateSeasonSchedule`, `PlayoffService`,
`findTeamPlayerLeaders`, `playerStatsTracker`, `RosterService`, `drizzlePlayerRepository`. The live
facade, `prepareTeamRoster`, `simulateInstantGame` and `finalizeGame` take the roster scope from the
game's season. `resolveCurrentSeasonId` stays for the Express and only considers base seasons.
