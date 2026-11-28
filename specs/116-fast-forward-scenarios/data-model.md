# Data Model: Fast-Forward a Test Career to a Scenario

No migration. Everything new is kept in two existing jsonb columns: the run's mark
(`careers.fast_forward`, RED-96) and the live game's saved situation (`live_games.situation`).

## FastForwardScenario (new, `league/src/services/fastForward/types.ts`)

```text
{ kind: 'alive', round: PlayoffRound }        # the team still alive, before its game of round
{ kind: 'eliminated', round: PlayoffRound }   # the team lost its game of round
{ kind: 'champion' }                          # the team won the Super Bowl
{ kind: 'fired' }                             # the coach dismissed
```

`PlayoffRound` is `'wild_card' | 'divisional' | 'conference' | 'super_bowl'` (`@endzone/shared`).
Ten scenarios in all (FR-001).

Its event value (`scenarioKey`): `alive_<round>`, `eliminated_<round>`, `champion`, `fired`.

## FastForwardTarget (changed)

```text
{ kind: 'week', week }            # unchanged
{ kind: 'regularSeasonEnd' }      # unchanged
{ kind: 'superBowl' }             # unchanged
{ kind: 'nextSeason' }            # unchanged
{ kind: 'scenario', scenario: FastForwardScenario }   # new
```

`targetReached` and `targetRefusal` answer `false` / `null` for a scenario target; scenario runs are
judged by the scenario functions below.

## FastForwardMark (changed, `careers.fast_forward`)

| Field          | Type                                 | Meaning                                              |
| -------------- | ------------------------------------ | ---------------------------------------------------- |
| …              |                                      | RED-96's fields, unchanged                           |
| `steering`     | `{ gameId: string; tried: number }?` | a team game whose attempts go on in the next call    |
| `steeredGames` | `number?`                            | team games kept with a variation above 0 in this run |
| `attempts`     | `number?`                            | attempts made in this run, all games                 |

- All three are absent on a calendar run and on a mark written before the release.
- `steering` is set by a pending step and removed by the step that keeps the game. A `steering`
  whose `gameId` is not the current week's team game is ignored (counts restart at 0).
- `touchedAt` is refreshed by every step, pending steps included.

## Live situation (changed, `live_games.situation`)

| Field           | Type      | Meaning                                                           |
| --------------- | --------- | ----------------------------------------------------------------- |
| `seedVariation` | `number?` | the variation the game's snaps after the kickoff were played with |

- Written only when above 0. Absent means 0, which is today's seed.
- `BackgroundGameWorker.seedVariation?: number` carries it in memory; `toSituation` /
  `applySituation` copy it.

## Seed derivation (changed, `snapSeed.ts`)

```text
seedOf(gameId, snap, variation = 0) =
  variation === 0 ? fnv1a(`${gameId}#${snap}`)               # today, unchanged
                  : fnv1a(`${gameId}#${snap}~${variation}`)
```

Snap 0 (the opening kickoff) is always played with variation 0. An attempt `n` of a game (1-based)
plays snaps 1 and up with variation `n - 1`.

## ScenarioNeed (new, pure)

```text
'win' | 'loss' | 'wildCardSeed'
```

`wildCardSeed` is met when, after the attempt and the week's other games, the conference's seeding
gives the team a seed from 2 to 7. A tie meets neither `win` nor `loss`. Rules: research D7.

## ScenarioStanding (new, read once per step)

| Field                  | Meaning                                                                  |
| ---------------------- | ------------------------------------------------------------------------ |
| `position`             | `CareerPosition` (RED-96)                                                |
| `teamId`, `conference` | the career's team                                                        |
| `seed`                 | `team_stats.playoff_seed` or null                                        |
| `finish`               | `team_stats.playoff_finish` or null                                      |
| `teamGame`             | the team's game of the current week: id and status, or null (bye)        |
| `openDismissal`        | the career has a dismissal not yet resolved                              |
| `winPoints`            | the team's wins + ties / 2                                               |
| `bestOtherWinPoints`   | the most win points of another team of its conference                    |
| `lostLastGame`         | the team's latest completed regular-season game was a loss               |
| `lastConferenceWeek`   | no game of a conference team is scheduled in a later regular-season week |

## ScenarioOutcome (new, pure)

- `scenarioReached(scenario, standing, step) → boolean`
- `scenarioFailure(scenario, standing, step) → string | null` (Portuguese reason)
- `scenarioRefusal(scenario, standing) → string | null` (Portuguese message, says where the
  career stands)

Cases: research D9.

## FastForwardStep (changed)

| Field                  | Change                                                                                 |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `closed`               | gains `{ kind: 'pending', week }`: the team's game is still being attempted, week open |
| `closed.team` (played) | gains `steered?: boolean`: kept with a variation above 0                               |
| `dismissal`            | new: `DismissalReason` written by the week this step closed, or null                   |

## ScenarioStep (new, answer of the league's `scenarioStep`)

| Field      | Meaning                                                                       |
| ---------- | ----------------------------------------------------------------------------- |
| `step`     | the `FastForwardStep`                                                         |
| `progress` | `{ steering?, steeredGames, attempts }` to write into the mark                |
| `outcome`  | `{ kind: 'continue' }`, `{ kind: 'reached' }` or `{ kind: 'failed', reason }` |

## State of a scenario run

```text
start ──refused──▶ (nothing changes)
  │ mark taken
  ▼
step ──pending──▶ step (same week, attempts go on; mark touched with steering)
  │ week closed
  ├─ reached ──▶ mark cleared, event `reached`
  ├─ failed  ──▶ team game played out if in progress, mark cleared, event `failed`
  └─ continue ─▶ next step
cancel ──▶ team game played out if in progress, mark cleared, event `cancelled`
lapse  ──▶ next start records `abandoned` (RED-96)
```
