# Contract: renewal Server Action and page data

Every action goes through `playerAction`, so a session, a career and an active coach are required; a
dismissed coach gets `not_allowed`. Results are `ActionResult<T>`; a refusal that the screen explains
is part of the success value (`RenewalResult`), as the Market's offer is.

## Action (`packages/website/game/server/actions/renewals/offerRenewal.ts`)

| Action         | Input                                              | Success                 |
| -------------- | -------------------------------------------------- | ----------------------- |
| `offerRenewal` | `{ playerId: string, salary: number, years: int }` | `RenewalResult` (below) |

Order of the checks: window, the player is on the coach's team and expiring, not renewed, years 1 to
5, salary not under the veteran minimum, next season's cap; then the player's interest. Any of the first
five refuses with its `reason` before the player answers; the cap adds `missing`; a low interest
refuses with `interest_low`, the `interest` level (`warm` or `cold`) and the three `factors` (money,
role, record) and saves the level; an accepted offer saves the contract and returns the new cap space.

## Read models (league services, called by the page, the Central and the hub)

- `loadRenewalsPage(db, scope)` returns `RenewalsPage`, or null when the career has no season to renew
  (the page redirects to the Central).
- `loadRenewalsBlock(db, scope)` returns `RenewalsBlock`, or null when the window is closed or no
  contract ends; the hub snapshot carries it as `renewals`.

## Start the next season

`startNextSeason` keeps its input and result and calls `runOffseason` in `decided` mode; its result also
carries `playersLeft`. The screen's button opens the "players will leave" dialog when the hub's
`renewals.leaving` is above zero, and sends the action on confirm.

## Page

`/play/renewals` (`app/play/renewals/page.tsx`, `gamePaths.renewals`). Server component loads
`loadRenewalsPage`; the client calls the action and refreshes the route after each answer.

## Events

| Event                  | Where   | Properties                                             |
| ---------------------- | ------- | ------------------------------------------------------ |
| `renewals_viewed`      | browser | `state`: `open`, `closed`                              |
| `renewal_offered`      | server  | `result`: `accepted`, `refused`, `invalid`; `interest` |
| `renewal_players_left` | server  | `count`                                                |
