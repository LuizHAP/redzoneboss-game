# Research: Contract renewals

Read on `main` at `dcaade07`.

## 1. Where a pending renewal lives

- **Decision**: three nullable columns on `career_players`: `renewal_salary`, `renewal_years`,
  `renewal_refusal`. A row with `renewal_salary` set is renewed; `renewal_refusal` holds the level
  (`warm` or `cold`) of the last refusal and is cleared on accept.
- **Rationale**: the renewal belongs to one player of one career and lives only until the next season
  starts; a table would need its own keys, locks and cleanup. The additive columns keep the previous
  release working (FR-016, constitution V).
- **Alternatives**: a `contract_renewals` table (more joins for nothing); keeping the offer only in the
  browser (lost on leaving, breaks FR-013).

## 2. Acceptance rule

- **Decision**: `interest()` from the free agency, with the asking contract of `askingContract` at
  `unsignedWeeks` 0, the veteran minimum from the league rules, the team's win percentage of the
  completed season, and `startsAtPosition` over the team's active players (the player included).
- **Rationale**: the issue asks that the player accept "conforme o interesse"; reusing the rule keeps
  one tuning surface (the thresholds in `marketThresholds`) and the tests of RED-17 cover its weights.
- `startsAt` is a private function in `makeOffer.ts`; it is extracted to a domain function so both
  services call the same one.

## 3. The cap that validates an offer

- **Decision**: the next season's payroll: salaries of the coach team's players with more than one
  year left, plus the pending renewals; the expiring players without a renewal count zero. An offer is
  refused when that payroll plus its salary (minus the player's own pending renewal, when he is being
  re-offered) is above the cap. Retirements are not known yet and are ignored; the draft's own cap
  check protects the rookies.
- **Rationale**: it is the cap the team will have when the contracts start, which the spec asks to
  show, and it already moves when the coach releases someone.

## 4. Window

- **Decision**: open exactly while the season status is `completed` (`runOffseason` refuses any other
  status and opens the next year, which ends the window).
- **Rationale**: the same moment the offseason can start; no new state to store. After the new season
  opens the actions are refused as `window_closed`.

## 5. What "Start the next season" does to the coach's expiring players

- **Decision**: after `planOffseason`, `planCoachExpirations` takes the coach team's players with one
  year left and not retiring: with a pending renewal they get its years and salary; without one they
  are freed in `decided` mode (through `freePlayers`, as `releaseExpiring` does for the other teams) or
  keep `renewContract` in `automatic` mode. A retiring player retires whatever his renewal says. The
  pending columns are cleared for every player of the career.
- **Rationale**: it replaces the automatic renewal exactly where the issue asks and leaves the other
  teams, `planOffseason` and its tests untouched.
- `runOffseason` takes the mode as a required option: the website's action passes `decided`, the admin
  fast forward and the tests that chain seasons pass `automatic`.

## 6. Player left, asking price

- **Decision**: a freed player enters the pool with `unsignedWeeks` 0, so the free agent list shows his
  asking contract at full price; nothing special marks him.
- **Rationale**: spec User Story 3 scenario 3; no new rule.

## 7. Concurrency

- **Decision**: `offerRenewal` takes `lockCareer` and reads the row inside the transaction, so two
  requests for the same player make one contract; the second sees `already_renewed`.

## 8. Left to tune by playing

- The weights and thresholds are the free agency's named values; the renewal can get its own discount
  later without changing the screen.
