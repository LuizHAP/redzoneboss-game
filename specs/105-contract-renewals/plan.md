# Implementation Plan: Contract renewals

**Branch**: `lpansarini/red-105-mercado-renovacao-de-contratos` | **Date**: 2026-11-19 | **Spec**: [spec.md](spec.md)

## Summary

The coach negotiates the contracts that end, between the end of the season and "Start the next
season". An offer is checked (window, years, minimum, the next season's cap), then the player answers
by the free agency's interest rule. An accepted renewal is saved on the player's row as a pending
contract; "Start the next season" applies it, and frees every expiring player of the coach's team
that has none, instead of renewing him by itself. The admin fast forward keeps the automatic renewal.
Everything reuses the free agency's asking contract, interest and offer rules from RED-17.

## Technical Context

TypeScript, Drizzle on Supabase Postgres (PGlite in tests), Next.js Server Actions, React 19, Vitest.
No new dependency. Three nullable columns on `career_players`, no new table. The league's logic goes in
`packages/league` (`domains/renewal/*` pure, `services/renewal/*` over the database), the shared view
types in `packages/shared/src/types/renewal.ts`, the screen in `packages/website/game`.

## Constitution Check

- I: every file below maps to an FR of the spec.
- II: each rule is a pure function with a test (cap next season, offer validation, the outcome of
  "Start the next season" for renewed, unrenewed, retiring and automatic cases); the answer is
  asserted for the same input and state giving the same answer; the cap check and the window have
  their own tests, shown to fail with the rule reverted.
- III: files stay under the size limits; no `index`, no barrel; types in `types.ts`.
- IV: the server decides the answer and the cap; the browser only sends an offer and shows the result.
- V: one additive migration (three nullable columns); the previous release ignores them and keeps
  renewing by itself.
- VI: three events and two features, catalog and dashboard entries in the polish phase.

No violation, so no Complexity Tracking.

## Design

**Domain (pure, `packages/league/src/domains/`)**

- `market/startsAtPosition/startsAtPosition.ts`: extracted from `makeOffer.ts`, used by both.
- `renewal/nextSeasonPayroll/nextSeasonPayroll.ts`: the coach team's payroll for the next season: the
  contracts with more than one year left plus the pending renewals; an expiring player with none counts
  zero.
- `renewal/validateRenewal/validateRenewal.ts`: window (`completed` only), the player is on the team
  and expiring, not renewed yet, years 1 to 5, salary not under the veteran minimum, next season's
  cap; returns a reason, with `missing` for the cap.
- `renewal/planCoachExpirations/planCoachExpirations.ts`: given the offseason plan and a mode
  (`decided` or `automatic`), returns the plan with the renewed players' contract and salary set and
  the ids to free.

**Persistence**: `career_players` gains `renewal_salary`, `renewal_years` and `renewal_refusal` (see
data-model.md). No other table changes.

**Services (`packages/league/src/services/renewal/`)**

- `offerRenewal.ts`: `lockCareer`, validate, `askingContract` (no unsigned discount) and `interest`,
  then save the pending contract on accept or the refusal level on refuse; one transaction.
- `loadRenewalsPage.ts` and `loadRenewalsBlock.ts`: the page rows and the Central block; the block is
  null when the window is closed or nothing ends.
- `repositories/renewal/renewalRows.ts`: read the coach team's expiring players with their pending
  renewal, save a renewal or a refusal, clear them.

**Offseason**: `runOffseason(tx, careerId, seasonId, { coachRenewals })` plans as today, then
`planCoachExpirations` adjusts the coach team's changes. `applyPlayerChanges` also writes the salary
of a renewed player; `freePlayers` frees the rest; the pending columns are cleared. `startNextSeason`
passes `decided`; `fastForwardWeek` and the existing tests pass `automatic`. The result carries how
many players left, for the event.

**Hub**: `HubSnapshot` gains `renewals: RenewalsBlock | null`, built like the draft block.

**Website (`packages/website`)**

- `game/server/actions/renewals/offerRenewal.ts` through `playerAction`; data in
  `game/server/data/renewals/getRenewalsPage.ts`.
- `app/play/renewals/page.tsx` (redirects to the Central when there is nothing to renew) and
  `game/screens/renewalsScreen/` with the cap strip, the expiring list, the offer panel and the
  "players will leave" dialog opened by the "Start the next season" button.
- `game/components/hq/renewalsBlock/` and the career bar tab `Renewals` after `Market`; `gamePaths`
  and `careerPaths` get the address; the Market cap screen links each expiring contract to it.
- Deviation from the artboards: the Market build shows the player's interest only after he answers,
  so the offer panel does the same (the level and the three factors in the refusal), instead of a bar
  before sending. The cap impact before and after is computed in the browser from the page data.

**Analytics**: `renewals_viewed` (browser), `renewal_offered` and `renewal_players_left` (server),
features `renewals` and `central.renewals`, two charts in the engagement dashboard.

## Project Structure

```text
specs/105-contract-renewals/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md  tasks.md
└── contracts/renewalActions.md

packages/database/src/schema/careerPlayers.ts            (three columns)
supabase/migrations/<ts>_contract_renewals.sql           (generated)
packages/shared/src/types/{renewal.ts,hub.ts}
packages/league/src/domains/{market/startsAtPosition,renewal/*}
packages/league/src/repositories/renewal/renewalRows.ts
packages/league/src/services/{renewal/*,offseason/*,fastForward/fastForwardWeek/*,hub/*}
packages/website/{app/play/renewals,game/screens/renewalsScreen,game/components/hq/renewalsBlock,
  game/server/actions/renewals,game/server/data/renewals,game/lib/renewals,lib/analytics}
```
