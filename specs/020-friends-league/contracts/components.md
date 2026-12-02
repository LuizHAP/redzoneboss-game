# Contract: screens, components, props

`G/` is `packages/website/game/`. Every component is a camelCase folder with its main file named
after it, its types in `types.ts`, a test beside it; at most 200 lines. Screens are rendered by the
pages of `contracts/routes.md`. The look follows the artboards by title (plan, Design source); the
game's tokens and `ui` components are used, no new color.

## New screens (`G/screens/`)

| Screen               | Props                                                      | Renders                                                                                  | Board                                                                     |
| -------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `createLeagueScreen` | `{ clubs: ClubOption[], defaultMinutes, groupsOfAccount }` | `createLeagueForm`, then `leagueInviteCard` on success                                   | `Liga · criar`                                                            |
| `leagueScreen`       | `{ league: LeagueView }`                                   | `clubPicker`, `leagueLobby`, a running summary with `worldSwitch`, or the complete state | `Liga · escolher clube`, `Liga · sala de espera`, `Liga · mudar de mundo` |

## New components (`G/components/leagues/`)

| Component           | Props                                                                          | Does                                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `createLeagueForm`  | `{ clubs, defaultMinutes }`                                                    | name, `<input type="time">` (21:00), the club grid; reads the browser's time zone; calls `createLeague`                                  |
| `clubPicker`        | `{ groupId, clubs: { teamId, abbreviation, name, heldBy: string \| null }[] }` | the 32 clubs, taken ones disabled with the username; calls `takeClub`; refreshes on "club taken"                                         |
| `leagueLobby`       | `{ league: LeagueView }`                                                       | `leagueMemberList`, the code and link (`leagueInviteCard`), `startLeagueAction` for the owner                                            |
| `leagueMemberList`  | `{ seats: LeagueSeatView[], showReady: boolean }`                              | username, club, "sem clube", ready or waiting; plain text, never markup                                                                  |
| `leagueInviteCard`  | `{ code, link }`                                                               | wraps RED-132's `inviteCard` and `copyField` with the league's copy                                                                      |
| `startLeagueAction` | `{ groupId, humans }`                                                          | "Começar liga", disabled under 2 humans with the reason; calls `startLeague`                                                             |
| `leagueWeekCard`    | `{ week: LeagueWeekView }`                                                     | the week, `deadlineCountdown`, the own game's state, `readyButton`, `leagueMemberList`, `closedWeekNote`                                 |
| `readyButton`       | `{ groupId, week, ready, gameState, againstHuman }`                            | "Pronto" or "Desfazer"; asks the confirmation of FR-020 when the game is unplayed; calls `setReady`                                      |
| `deadlineCountdown` | `{ deadlineAt: string \| null, closing: boolean }`                             | "Fecha em 3 h 12 min", re-rendered each minute from the clock (no request); "Fechando a semana…" when overdue                            |
| `closedWeekNote`    | `{ close: LeagueWeekView['lastClose'], seats }`                                | how the last week closed (everyone ready, deadline, owner) and for which humans the AI played (`Liga · semana fechada`)                  |
| `worldSwitch`       | `{ active: 'league' \| 'solo', hasSolo: boolean, leagueName }`                 | two segments, "Liga" and "Minha carreira"; calls `switchWorld`; the empty state offers choosing a franchise when there is no solo career |

`deadlineCountdown` ticks a clock locally; it makes no request on a timer (FR-028).

## Changed existing components

| File                                                                 | Change                                                                                                                            |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `G/components/career/careerBar/components/careerTabs/careerTabs.tsx` | a `league` prop hides Job and Market (always shown today), Renewals and Draft; "Grupos" stays                                     |
| `G/components/career/careerBar/careerBar.tsx`                        | passes `league` from the snapshot; renders `worldSwitch` in its header when the account has both worlds or a league               |
| `G/components/hq/weekGameCard/weekGameCard.tsx`                      | when the snapshot has a league week, `leagueWeekCard` replaces `AdvanceAction` and `PlayoffChoicesAction` (the week's views stay) |
| `G/components/hq/hqPage/hqPage.tsx`                                  | passes the league week to `HqContent`; `useAdvanceToNextWeek` is not used for a league member                                     |
| `G/components/standings/humanChip/humanChip.tsx` (new)               | the username chip beside `youChip` on a club row of Standings and on a Schedule game                                              |
| `G/components/groups/groupListItem/`, `groupActions/`                | a "Liga" badge on a league group; "Criar liga com amigos" beside "Criar grupo"                                                    |
| `G/screens/groupScreen/`                                             | a league group renders `leagueScreen`, not the ranking                                                                            |
| `G/components/groups/createGroupForm/`                               | unchanged; the league form is its own component                                                                                   |

## States each component shows (FR-041)

Loading (`loading.tsx` of the groups route, skeletons), empty, error (`error.tsx`), no permission
(the not-found screen). `leagueWeekCard`: `waiting`, `ready`, `ownGameUnplayed`, `ownGameInProgress`,
`ownGameFinal`, `bye`, `outOfPlayoffs` ("Seu time está fora: você conta como pronto"), `closing`,
`closed` (the note), `seasonComplete` (the champion and the next-season message). Tap targets 44 px,
every action reachable by keyboard, 360 px with no horizontal scroll (SC-010). A lost live
connection is P2.

## Hooks

`useCopyToClipboard` (RED-132, reused). No new hook in P1; P2 adds `useLeagueChannel`
(`contracts/realtime.md`).
