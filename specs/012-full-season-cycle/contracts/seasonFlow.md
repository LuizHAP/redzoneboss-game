# Contract: Season Flow (league services and Server Actions)

Every service takes the transaction it runs in; the Server Actions own the transaction and the
analytics. Types live in each unit's `types.ts`.

## Shared

```ts
type PlayoffRound = 'wild_card' | 'divisional' | 'conference' | 'super_bowl';
type PlayoffFinish = PlayoffRound | 'champion';
type SeasonTransition = 'playoffs_started' | 'round_scheduled' | 'season_completed' | null;
```

`PlayoffRound` and `PlayoffFinish` are exported from `@endzone/shared` (the hub and the bracket
read them too).

## `advanceSeasonWeek(db, { seasonId?, week? })` (existing, `services/season/advanceSeasonWeek.ts`)

Unchanged guards: 404 without a season; 409 while a game of the week is unfinished or in progress.
New:

- 409 `Season is complete` when the season's status is `completed`.
- Inside its transaction it locks the season row, finalizes the week, then calls
  `advanceSeasonStage`.
- Returns `{ currentWeek: number; status: SeasonStatus; transition: SeasonTransition }`.
- Calling it twice for the same `week` never schedules a round twice nor advances two weeks.

## `advanceSeasonStage(tx, season, closedWeek)` (`services/season/stages/advanceSeasonStage.ts`)

| Input state                                             | Effect                                 | `transition`       |
| ------------------------------------------------------- | -------------------------------------- | ------------------ |
| `regular`, `closedWeek < totalWeeks`                    | `currentWeek = closedWeek + 1`         | `null`             |
| `regular`, `closedWeek = totalWeeks`                    | `startPlayoffs`                        | `playoffs_started` |
| `playoffs`, round ≠ Super Bowl closed                   | `closePlayoffRound` → next round       | `round_scheduled`  |
| `playoffs`, Super Bowl closed                           | `closePlayoffRound` → `completeSeason` | `season_completed` |
| `playoffs`, a week whose round has games still unplayed | refused by the existing 409            | —                  |

### `startPlayoffs(tx, seasonId)`

- Writes `division_rank` (1–4) for every team and `playoff_seed` (1–7) for 7 teams per conference
  from `calculatePlayoffSeeds`.
- Inserts 6 Wild Card games (`2v7`, `3v6`, `4v5` per conference, higher seed home, its stadium),
  week `totalWeeks + 1`, `playoff_round = 'wild_card'`.
- Season: status `playoffs`, `currentWeek = totalWeeks + 1`.
- Idempotent: returns without writing when the season already has Wild Card games.

### `closePlayoffRound(tx, seasonId, round)`

- Precondition: every game of the round is completed; a playoff game never ends tied (postseason
  overtime), so each has one winner.
- Losers' `playoff_finish = round`.
- Next round from `nextRoundPairings(round, survivors)`:
  - `divisional`: per conference, seed 1 hosts the lowest surviving seed; the other two meet,
    higher seed home (4 games);
  - `conference`: per conference the two survivors, higher seed home (2 games);
  - `super_bowl`: the two conference champions at the better seed's stadium (better regular-season
    win percentage, then the league ranking order) (1 game).
- After the Super Bowl: loser `super_bowl`, winner `champion`; season `completed`, `endDate` = the
  Super Bowl's date.

## `runOffseason(tx, careerId, completedSeasonId)` (`services/offseason/runOffseason.ts`)

- Precondition: the season belongs to the career and is `completed`; else `BadRequestError`.
- Idempotent: when the career already has a season with `year + 1`, returns it without writing.
- Writes, in order: rating changes, aging, retirements and rookies, contracts,
  `offseason_player_changes`, the new season (`year + 1`, `regular`, week 1, `total_weeks` 18),
  its `team_stats`, its generated schedule (272 games).
- Returns `{ seasonId: string; year: number; seasonNumber: number }` (`seasonNumber` = the
  career's count of seasons, 2 for the second).
- Touches only rows of this career: `career_players` with its `career_id`, new `players` rows with
  its `career_id`, its seasons.

## `generateNflSchedule(input, random)` (`domains/schedule/generateNflSchedule.ts`, pure)

```ts
interface ScheduleInput {
  year: number;
  teams: Array<{ id: string; conference: 'AFC' | 'NFC'; division: Division; stadiumId: string }>;
  // Last season's division_rank per team; the first generated season reads the copied base one.
  divisionRank: Map<string, number>;
}
interface ScheduledGame {
  week: number; // 1–18
  homeTeamId: string;
  awayTeamId: string;
  stadiumId: string;
  scheduledDate: string; // ISO date
}
```

Returns 272 games that pass `validateSchedule` or throws `ScheduleGenerationError` after the
restart budget (research R10).

## Server Actions (`packages/website/game/server/actions/season/`)

### `advanceWeek({ week })` (existing)

`ActionResult<{ currentWeek: number; transition: SeasonTransition }>`. New refusal:
`not_allowed` "The season is over" for a completed season. Sends `week_advanced` as today and the
transition's event (contracts/analytics.md).

### `startNextSeason()` (new)

- Input: none (the player's active career and its current season).
- Refusals: `not_allowed` "Choose a team first" without a career; `not_allowed` "The season is not
  over yet" when the current season is not `completed`.
- Runs `runOffseason` in one transaction; returns `ActionResult<{ seasonId: string; year: number }>`;
  refreshes the page so the Central reads the new season.
- Sends `season_started` only when this call opened the season (not on an idempotent repeat).

### `generatePlayoffs` and `resetSeason` (development tools, existing)

`generatePlayoffs` calls `startPlayoffs` (idempotent). `resetSeason` reschedules the current
season through `scheduleSeason` and clears its playoff games, seeds and finishes.
