# Data Model: Player trades

Two new tables in `packages/database/src/schema/careerTrades.ts`, RLS enabled like every career
table. No column changes elsewhere; a trade writes existing `career_players` columns. Ids and
timestamps follow `career_press_questions`: a text id from `crypto.randomUUID()` and `now()::text`.

## `career_trades`

| Column               | Type               | Notes                                                |
| -------------------- | ------------------ | ---------------------------------------------------- |
| `id`                 | text, pk           | a random UUID                                        |
| `career_id`          | text, fk `careers` |                                                      |
| `season_id`          | text, fk `seasons` | the season it was made or proposed in                |
| `week`               | integer            | the season's current week then (0 before week 1)     |
| `team_id`            | text, fk `teams`   | the other team (always an AI team of the career)     |
| `proposed_by`        | text, check        | `coach` or `ai`                                      |
| `status`             | text, check        | `pending`, `accepted`, `declined`, `expired`         |
| `expires_after_week` | integer, null      | set on AI proposals; the week whose close expires it |
| `created_at`         | text               | default `now()::text`                                |
| `decided_at`         | text, null         | set when it leaves `pending`                         |

Index on (`career_id`, `status`). Check: `proposed_by = 'coach'` implies `status = 'accepted'` (a
refused coach trade is not saved).

## `career_trade_players`

| Column         | Type                     | Notes                   |
| -------------- | ------------------------ | ----------------------- |
| `trade_id`     | text, fk `career_trades` | on delete cascade       |
| `player_id`    | text, fk `players`       |                         |
| `from_team_id` | text, fk `teams`         | the team that gives him |

Primary key (`trade_id`, `player_id`). The receiving team is the other side of the trade.

## Transitions

AI proposal: `pending` → `accepted` (coach accepts and the checks pass), `declined` (coach declines,
or accepts and a check fails), `expired` (its week closes, the deadline week closes, or a player in it
moved). Coach trade: inserted `accepted`.

## Rows an accepted trade writes on `career_players`

Each moved player: `team_id` = the other team, `status` = `active` or `practice_squad` (room first in
his own status), `salary` and `contract_years` unchanged, `is_starter` false, `depth_chart_position`
null (as a release leaves it; only the player details show it), `renewal_salary`, `renewal_years`,
`renewal_refusal` null. Then for both teams, the best active non-starter at each position a starter
left gets `is_starter` true.

## Shared view types (`packages/shared/src/types/trade.ts`)

- `TradeWindow`: `{ state: 'open' | 'closed'; deadlineWeek: number; closesThisWeek: boolean;
weeksLeft: number | null }`.
- `TradePlayerRow`: `playerId`, `name`, `position`, `overall`, `age`, `salary`, `contractYears`,
  `status`, `renewalSalary` (the coach's pending renewal, for next season's payroll).
- `TradePartner`: `teamId`, `name` (city and nickname), `shortName` (the nickname, as the banners
  say it), `abbreviation`, `record`.
- `TradeTeamSide`: a `TradePartner` with `payrollMode` (`current` or `next_season`), `payroll`,
  `activeCount`, `practiceSquadCount` and every non-retired player in `players`, so the browser's
  preview runs the server's rules on the same rows.
- `TradeProposalView`: `proposalId`, `team` (`TradePartner`), `receive` and `give`
  (`TradePlayerRow`), `capSpaceAfter`, `expiresAfterWeek`.
- `TradesPage`: `window`, `cap`, `coach: TradeTeamSide`, `partner: TradeTeamSide`, `partners`,
  `proposals`.
- `TradeProposalsBlock`: `count`, `proposals` (team name and both players, as on the artboard),
  `window`.
- `TradeReason`: `window_closed`, `game_in_progress`, `same_team`, `unknown_team`, `empty_side`,
  `too_many_players`, `duplicate_player`, `not_on_team`, `over_cap`, `roster_over`, `roster_short`,
  `not_pending`.
- `TradeInvalid`: `reason`, and `teamId`, `missing` (over the cap), `lacking` (required positions
  lost) and `active` (active players after the trade) when they apply.
- `TradeResult`: `{ accepted: true }`, `{ accepted: false } & TradeInvalid`, or
  `{ accepted: false; reason: 'refused'; gap: 'close' | 'far' }`.
- `ProposalAnswerResult`: `{ answer: 'accepted' }`, `{ answer: 'declined' }` or
  `{ answer: 'invalid' } & TradeInvalid`.
