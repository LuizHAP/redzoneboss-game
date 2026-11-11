# Tasks: Market: cap, free agency and releases

- [ ] T001 `packages/shared/src/types/market.ts`
- [ ] T002 `packages/database/src/schema/careerPlayers.ts` `unsignedWeeks`, `yarn db:generate`, rename the migration to `<timestamp>_market_unsigned_weeks.sql`
- [ ] T003 [US1] `domains/market/marketThresholds`, `capSummary`, `marketWindow` and tests (payroll, space, below floor, expiring, top salaries, window per season status)
- [ ] T004 [US2] `askingContract`, `interest`, `validateOffer` and tests (ask falls with unsigned weeks, interest monotone in salary, years, record and starter slot, validation order and reasons, determinism)
- [ ] T005 [US3] `releaseRule` and test (minimum active, last QB, K or P)
- [ ] T006 [US4] `planAiSignings`, `planExpiringReleases` and tests (cap and roster limits, weakest position, determinism, never the coach's team)
- [ ] T007 [US1][US2] `repositories/market/marketRows.ts`, `services/market/loadMarketPage.ts` and tests (career-scoped, filters, best rating first, same cap space as the hub)
- [ ] T008 [US2] `services/market/makeOffer.ts` and tests (accept joins active or practice squad, refusals change nothing, repeated offer, dismissed coach, closed window)
- [ ] T009 [US3] `services/market/releasePlayer.ts` and tests (frees cap, becomes free agent, blocked release)
- [ ] T010 [US4] `services/market/runAiMarket.ts`, `releaseExpiring.ts`, the weekly `unsigned_weeks` update; call them from `advanceSeasonWeek` and `runOffseason`; tests including the random-sequence invariant (SC-001)
- [ ] T011 [US1][US2] `app/play/market/page.tsx`, `game/screens/marketScreen/` (tabs, filters, offer panel, results, empty state), `gamePaths.market`, header tab and tests
- [ ] T012 [US2][US3] `makeOffer` and `releasePlayer` actions, Roster release dialog and tests
- [ ] T013 [US5] HQ market block (`hub` snapshot field, `marketBlock` component) and tests
- [ ] T014 events, feature entry and charts
- [ ] T015 gates, `yarn ci:local`, PR `RED-17: Mercado: cap, free agency e dispensar`
