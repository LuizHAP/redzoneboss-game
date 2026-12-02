# Contract: Server Actions, readers and the action manifest

Every action is built with `playerAction` (`packages/website/game/server/actions/playerAction.ts`):
it answers `game_closed` while the game is closed to an account that is neither invited nor admin,
`not_signed_in` without a session, and returns every expected failure as a result, never a thrown
error. The league actions pass `allowDismissed: true` and `allowBusy: true` (a solo career's
dismissal or fast-forward does not block the league, Edge Cases). Folder:
`packages/website/game/server/actions/leagues/`.

## Actions (P1)

| Action         | Input                                               | Does                                                                                                                                                                                                    | Refusals (`error` / reason)                                                                                                      | Event                                          |
| -------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `createLeague` | `{ name, deadlineTime: "HH:MM", timeZone, teamId }` | `createLeague` service: group, league, the owner's seat, in one transaction                                                                                                                             | `invalid_input` (name, time, zone, club); `username_not_chosen`; `group_limit`; `already_in_league`; `admin_account`             | `league_created`, `league_club_taken`          |
| `takeClub`     | `{ groupId, teamId }`                               | inserts the seat; makes the league the active world                                                                                                                                                     | `not_found` (not a member); `club_taken`; `already_seated`; `admin_account`; `username_not_chosen`                               | `league_club_taken`                            |
| `startLeague`  | `{ groupId }`                                       | owner only; 2 or more seats; builds the world; opens week 1 with its deadline                                                                                                                           | `not_found`; `not_owner`; `not_enough_humans`; `already_started`                                                                 | `league_started`                               |
| `setReady`     | `{ groupId, week, ready, confirmPlay?: boolean }`   | marks or clears the member's flag for `week`; when the own game is unplayed and `ready` is true, `confirmPlay` must be true and the AI plays it first; then closes the week when no human is waited for | `not_found`; `week_closed` ("A semana já fechou."); `needs_confirmation` (a result, not an error: the screen asks); `not_seated` | `league_ready_set`, maybe `league_week_closed` |
| `switchWorld`  | `{ world: 'league' \| 'solo' }`                     | flips `league_seats.playing`; `solo` needs a solo career, else answers `no_solo_career`                                                                                                                 | `not_found`; `no_solo_career`                                                                                                    | none                                           |

Result shapes (`actions/leagues/types.ts`):

```ts
createLeague → { groupId: string; code: string; name: string }
takeClub     → { leagueStatus: LeagueStatus }
startLeague  → { week: 1; deadlineAt: string }
setReady     → { ready: boolean; closed: boolean }           // closed: this call closed the week
              | { needsConfirmation: true }                  // ok result, nothing changed
switchWorld  → { world: 'league' | 'solo' }
```

Refusals are `ActionRefusal`s with `not_allowed` or `invalid_input` and a `message` from
`W/lib/leagues/leagueMessages.ts` (`contracts/copy.md`), carried by `leagueRefusal(code)` as RED-132's
`groupRefusal` does. A non-member of any kind gets `not_found`, the same text for an unknown league
(FR-036).

## Actions changed (P1)

| Action              | Change                                                                                                                                                               |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `joinGroup`         | event gains `league: true` for a league's group; a new refusal `already_in_league` ("Você já está em uma liga com amigos. Saia dela para criar ou entrar em outra.") |
| `leaveGroup`        | the service frees the seat and may delete the world; after it, when the group had a running league, `closeLeagueIfAllReady` runs for the others                      |
| `removeGroupMember` | same as `leaveGroup` for the removed member                                                                                                                          |

## Actions added in later phases (not in this pull request)

| Phase | Action           | Input                       | Does                                                     |
| ----- | ---------------- | --------------------------- | -------------------------------------------------------- |
| P2    | `changeDeadline` | `{ groupId, deadlineTime }` | owner only; recomputes the open week's deadline (FR-025) |
| P2    | `closeWeekNow`   | `{ groupId, week }`         | owner only; `closeLeagueWeek` with `via = 'owner'`       |
| P3    | `callPlay`       | `{ gameId, ... }`           | a human's call in a game of two humans                   |

## Readers (Server Components, `packages/website/game/server/data/leagues/`)

| Reader                | Input      | Answers                                                                                     | Access                                                                                     |
| --------------------- | ---------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `getLeaguePage`       | `groupId`  | `LeagueView` for the state of `contracts/routes.md`, or `null` (the page answers not-found) | membership first; also heals an overdue week for the member (R6)                           |
| `getLeagueCreatePage` | none       | the 32 clubs, the default time, the time zone placeholder, the account's group count        | a session; an account with no username is sent to choose one                               |
| `getLeagueWeek`       | the player | `LeagueWeekView` or `null` (a solo career)                                                  | the player's active world is a league world; carries only usernames, clubs, flags (FR-037) |

`getHub` returns the league's week on the `HubRead` (`league: LeagueWeekView | null`); `getStandings`
and `readScheduleGames` return `humans: Record<teamId, username>` for a league world (`{}` for a solo
one). No reader returns an email or a user id other than the member's own seat and, for the owner, the
ids `removeGroupMember` needs (as RED-132's group page does).

## `playerAction` changes (FR-017, R12)

- `PlayerActionOptions.soloOnly?: boolean`: when true and the verified player's career has `league`,
  the action answers `{ ok: false, error: 'not_allowed', message: 'Não disponível em uma liga com
amigos.' }` before the change runs.
- Before the change, when the player's active world is a league past its deadline, the action awaits
  `healOverdueLeagueWeek` (`G/server/league/healOverdueLeagueWeek.ts`), so a stale member's action
  answers `week_closed` instead of acting on a closed week.

## The action manifest (`G/server/actions/leagueActionPolicy.ts`)

```ts
export const LEAGUE_ACTION_POLICY: Record<string, 'solo' | 'league' | 'account'> = { ... };
```

- `solo`: set with `soloOnly: true`: `advanceWeek`, `resetSeason`, `startNextSeason`, `createSeason`,
  `generatePlayoffs`, `acceptJobOffer`, `answerEmployedOffer`, `answerPress`, `makeOffer`,
  `proposeTrade`, `answerTradeProposal`, `offerRenewal`, `makeDraftPick`, `passPick`, `autoPick`,
  `simDraft`, `watchRound`, `watchRoundToEnd`, `revealWatchedRound`, `watchTick`.
- `league`: acts on the world and works in it: `kickoff`, `playSnap`, `finishGame`, `simulateGame`,
  the live-game changes (`liveChange` callers), `releasePlayer`, `setPlayerStatus`,
  `readPlayerDevelopment`, `createSeasonCard`, `deleteSeasonCard`, and the five league actions.
- `account`: about the account, not a world: `me/*`, `groups/*`, `ideas/*`, `setRankingVisibility`.

`leagueActionPolicy.test.ts` globs `G/server/actions/**/*.ts`, finds every `playerAction(` call, and
fails when its file is in no list or when a `solo` file lacks `soloOnly: true`. The lists above are
confirmed against the files by the task that writes the manifest; a name that is not a
`playerAction` is dropped.
