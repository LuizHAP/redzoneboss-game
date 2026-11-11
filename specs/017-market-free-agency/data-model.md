# Data Model: Market

## career_players.unsigned_weeks (new column)

`integer not null default 0`. Weeks a free agent has spent without a team; the weekly close adds 1 to
every free agent of the career, a signing or a release sets it to 0. The previous release does not know
the column and inserts without it.

## Free agent (no new table)

A `career_players` row with `status = 'free_agent'`, `team_id = null`, `contract_years = 0`,
`is_starter = false`. His ask is computed from rating, age and `unsigned_weeks`, never stored.

## Offer (not stored)

`{ playerId, salary, years }` and its answer. It is measured by the `free_agent_offer_made` event.

## State transitions

- free agent -> team (accepted offer): `team_id`, `status` (active, or practice_squad when the active
  roster is full), `salary`, `contract_years` set, `unsigned_weeks = 0`.
- team -> free agent (release or offseason expiry): `team_id = null`, `status = 'free_agent'`,
  `contract_years = 0`, `is_starter = false`, `depth_chart_position = null`, `unsigned_weeks = 0`.
