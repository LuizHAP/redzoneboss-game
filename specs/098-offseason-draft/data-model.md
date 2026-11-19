# Data Model: Offseason draft

New tables only; every table has RLS enabled and is read and written by the server.

## `drafts`

One per career and year.

| Column         | Type                          | Notes                                          |
| -------------- | ----------------------------- | ---------------------------------------------- |
| `id`           | text, pk                      | uuid                                           |
| `career_id`    | text, fk `careers`            |                                                |
| `season_id`    | text, fk `seasons`            | the new year's season; unique with `career_id` |
| `status`       | text, check `open`/`complete` | default `open`                                 |
| `current_pick` | integer                       | overall number on the clock, 225 when done     |
| `total_picks`  | integer                       | 224                                            |
| `trimmed_at`   | timestamptz, null             | set when the coach's roster trim ran           |
| `created_at`   | timestamptz                   |                                                |

Transitions: `open` to `complete` when the last slot is made or passed, in the same transaction that
runs `completeDraft`. Nothing reopens a draft.

## `draft_picks`

| Column          | Type                                     | Notes                              |
| --------------- | ---------------------------------------- | ---------------------------------- |
| `draft_id`      | text, fk `drafts`                        | pk with `overall`                  |
| `overall`       | integer                                  | 1 to 224                           |
| `round`         | integer                                  | 1 to 7                             |
| `pick_in_round` | integer                                  | 1 to 32                            |
| `team_id`       | text, fk `teams`                         | owner                              |
| `outcome`       | text, check `pending`/`drafted`/`passed` | default `pending`                  |
| `prospect_id`   | text, null                               | set when drafted; unique per draft |
| `made_by`       | text, null, check `coach`/`auto`/`ai`    | null while pending or passed       |
| `pass_reason`   | text, null, check `no_cap_space`/`coach` |                                    |

Index on `(draft_id, team_id)` for the coach's picks.

## `draft_prospects`

| Column                                                                      | Type               | Notes                                         |
| --------------------------------------------------------------------------- | ------------------ | --------------------------------------------- |
| `draft_id`                                                                  | text, fk `drafts`  | pk with `id`                                  |
| `id`                                                                        | text               | the future `players.id`                       |
| `first_name`, `last_name`, `position`, `age`, `height`, `weight`, `college` | as `players`       |                                               |
| `overall_rating`                                                            | integer            | the real rating, never sent before the draft  |
| `potential`                                                                 | text, check grades | `A+` `A` `B+` `B` `C+` `C` `D`                |
| `range_low`, `range_high`                                                   | integer            | contain `overall_rating`; width is a constant |
| `rank`                                                                      | integer            | board order by value, 1 is best               |
| `drafted`                                                                   | boolean            | default false                                 |

Index on `(draft_id, drafted, rank)` for the board.

## Rows a pick writes

`players` (`careerId`, team null, status `active`, the prospect's identity and real rating, a jersey
number free on the team) and `career_players` (team, status `active`, slot salary, four years, age,
experience 0, rating), as the rookies of today. Undrafted prospects get the same two rows at
completion with team null, status `free_agent`, contract years 0 and the veteran minimum salary.

## Shared view types (`packages/shared/src/types/draft.ts`)

- `BoardProspect`: `id`, `name`, `position`, `age`, `college`, `rangeLow`, `rangeHigh`, `potential`,
  `rank`. No real rating.
- `DraftedProspect`: the same plus `overall`, `salary`, `years`.
- `DraftPickView`: slot, team mark data, `outcome`, `madeBy`, the drafted prospect.
- `DraftPageData`: state (`on_clock`, `waiting`, `complete`), current slot, board, feed, the coach's
  picks, team needs, class when complete, roster warning.
- `DraftBlockData`: state, slot, picks left, rookies signed, rookie payroll, top pick.
