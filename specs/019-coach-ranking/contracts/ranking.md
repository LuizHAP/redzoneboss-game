# Contract: Coach ranking

## Shared types (`@endzone/shared/types/ranking`)

- `RankingBoardKind`: `'week' | 'season' | 'career'`.
- `RankingRow`: `{ position, change: number | 'new' | null, userId, username, team: HubTeamSummary |
null, points }`; `change` is the places gained (positive) or lost (negative), `0` for no change.
- `RankingBoard`: `{ kind, rows: RankingRow[] (at most 100), startsAt?: string, resetsAt?: string }`
  (`startsAt` and `resetsAt` only for the week board).
- `RankingPage`: `{ boards: Record<RankingBoardKind, RankingBoard>, me: Record<RankingBoardKind, RankingRow | null> | null }`.

## Page `/ranking`

- Public, no sign-in. `?board=week|season|career` picks the board (default `week`).
- A signed-in visible coach sees their row highlighted and, above the table, their position and points
  (also when they are outside the first 100: `me` carries their own row).

## Server action `setRankingVisibility({ visible })`

- A signed-in player; answers `{ ok: true, data: { visible } }`. Idempotent. Sends
  `ranking_visibility_changed` after the response.

## Events

- `ranking_viewed` (browser): `{ board, signed_in }`.
- `ranking_visibility_changed` (server): `{ visible }`.
- `feature_used` gets `ranking`.
