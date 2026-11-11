# Contract: Market

## Shared types (`@endzone/shared/types/market`)

- `MarketWindow`: `'open' | 'in_season' | 'closed'`.
- `CapSummary`: `{ payroll, cap, floor, space, belowFloorBy: number | null, expiring: CapContract[], topSalaries: CapContract[] }`.
- `CapContract`: `{ playerId, name, position, overall, age, salary, yearsLeft }`.
- `FreeAgentRow`: `{ playerId, name, position, overall, age, askSalary, askYears, unsignedWeeks }`.
- `OfferReason`: `'interest_low' | 'no_cap_space' | 'roster_full' | 'salary_too_low' | 'years_invalid' | 'window_closed' | 'not_free'`.
- `OfferResult`: `{ accepted: true, contract } | { accepted: false, reason: OfferReason, missing?: number }`.
- `MarketPage`: `{ window, cap: CapSummary, freeAgents: FreeAgentRow[] (at most 50), filters }`.

## Page `/play/market`

- Needs a signed-in player with a team. `?tab=cap|free_agents`, `?position=`, `?minOverall=`,
  `?maxAge=` (defaults: cap tab, all positions). A dismissed coach is sent to `/play/fired`.

## Server actions

- `makeOffer({ playerId, salary, years })` -> `ActionResult<OfferResult>`; a refusal is data, not an
  error. Sends `free_agent_offer_made`.
- `releasePlayer({ playerId })` -> `ActionResult<{ spaceGained }>`; refused as `release_blocked` with
  the reason. Sends `player_released`.

## Events

- `market_viewed` (browser): `{ tab }`.
- `free_agent_offer_made` (server): `{ result, reason, position }`.
- `player_released` (server): `{ position }`.
- `feature_used` gets `market`.
