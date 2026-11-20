# Data Model: Contract renewals

One table gets three nullable columns. RLS is already enabled on it.

## `career_players` (new columns)

| Column            | Type                   | Notes                                                           |
| ----------------- | ---------------------- | --------------------------------------------------------------- |
| `renewal_salary`  | double precision, null | the accepted salary per year; set means renewed                 |
| `renewal_years`   | integer, null          | the accepted length, 1 to 5; set together with `renewal_salary` |
| `renewal_refusal` | text, null, check      | `warm` or `cold`: the interest level of the last refusal        |

Check: `renewal_salary` and `renewal_years` are both null or both not null; `renewal_refusal` is null
or one of `warm`, `cold`. Both cleared on accept (`renewal_refusal`) and for every row when the next
season starts.

Transitions: `to renew` (all null) → `refused` (refusal set) → `renewed` (salary and years set,
refusal null). A renewed player is not offered again.

## Rows the next season start writes

A renewed player: `contract_years` = `renewal_years`, `salary` = `renewal_salary`, the rest as today
(age, experience, rating). An unrenewed expiring player of the coach's team in `decided` mode:
`team_id` null, status `free_agent`, `contract_years` 0, off the depth chart (`freePlayers`).

## Shared view types (`packages/shared/src/types/renewal.ts`)

- `RenewalStatus`: `to_renew`, `renewed`, `refused`.
- `RenewalRow`: `playerId`, `name`, `position`, `overall`, `age`, `salary`, `askSalary`, `askYears`,
  `status`, `renewedSalary`, `renewedYears`, `refusal` (`warm` or `cold` or null).
- `RenewalsPage`: `window` (`open` or `closed`), `year` (the next season), `payroll`, `cap`, `floor`,
  `space` (all next season's), `rows`, `renewedCount`, `leavingCount`.
- `RenewalsBlock`: `window`, `total`, `renewed`, `space`, `leaving`, `topLeaving` (name, position,
  overall, ask) or null.
- `RenewalReason`: `window_closed`, `not_expiring`, `already_renewed`, `years_invalid`,
  `salary_too_low`, `no_cap_space`, `interest_low`.
- `RenewalResult`: accepted with `salary`, `years`, `space`; or refused with `reason`, `missing` for the
  cap, and `interest` (`InterestLevel`) with its `factors` for `interest_low`.
