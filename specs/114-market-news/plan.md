# Implementation Plan: News for Trades, Signings and Renewals

**Branch**: `lpansarini/red-114-noticias-trocas-contratacoes-e-renovacoes` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/114-market-news/spec.md`

## Summary

The league feed gains one news type, `market`, written by the server at the moment a move is made,
in the transaction that makes it. A completed trade (`applyTrade`), a signing that would start for
its team and rates at least 84 (`runAiMarket` for the AI, `makeOffer` for the coach) and a renewed
starter that rates at least 88, the 12 best of an offseason (`runOffseason`), each write one
`league_news` row through the existing `insertNews`, whose `dedupeKey` makes a second write add
nothing. The row carries the week of the move, and the news page's existing rule (it lists the weeks
already closed) does the rest: a move of an open week stays hidden until that week closes, a move of
week 0 shows as "Offseason" as soon as its season is open, and a move the coach makes after the
final is held in the finished season at the week that never closes, then carried to the next season
at week 0 when `runOffseason` opens it. No migration: the type is text, and the holding needs no
table. On the page, the "Market" chip joins the filter row, the week 0 group reads "Offseason", and
`NewsTitle` links every player the headline names. The release running during the deploy reads the
new rows without failing: every reader of the type renders an unknown one as an empty label.

## Technical Context

**Language/Version**: TypeScript 5, Node 24

**Primary Dependencies**: Next 16 (App Router, Server Components), React 19, Drizzle, the league
services (`market`, `trade`, `offseason`, `news`)

**Storage**: Supabase Postgres. No migration: rows of the existing `league_news` (type is text,
`dedupeKey` unique). Held moves are rows of the finished season with `week >= season.current_week`
(research D4)

**Testing**: Vitest on PGlite (league services, the simulation band test), Testing Library for the
News screen, the player page and the recap

**Target Platform**: the site's Next app on Vercel

**Project Type**: monorepo (shared, league, website)

**Performance Goals**: the news page loads its first items as fast as today (SC-004). The writes add
one batched insert and at most one name read per transaction; a weekly market run writes at most 6
items, an offseason at most 18 plus the coach's own (research D2, D3). Measured on PGlite: a
five-offseason market run takes about 11 s in total

**Constraints**:

- one idempotent write path: the `dedupeKey` of every market row is built from the move, never from
  a random id (research D5);
- the release still running during a deploy must not fail on a `market` row (research D7);
- no change to what a move does: the news is written after the move, from the same facts, and
  `planAiSignings`, `validateOffer`, `interest` and the trade rules stay as they are;
- an applied migration is never edited: none is written.

**Scale/Scope**: 32 teams, about 830 starters, 17 to 32 AI signings at a draft and 1 to 7 rated 84
or more at a week 1 close, 270 to 290 renewed starters per offseason (measured, research D2 and D3)

## Constitution Check

| Principle                | Check                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-driven           | Issue copied verbatim in the spec. Every task maps to an FR. The plan settles what the spec left to it (thresholds, cap, capture point, holding, idempotency, old release, `NewsTitle`) in research.md. Two choices touch the spec's wording and are marked for the owner there (D3: a per-write cap on signing news; D1: the coach's moves of week 1 are week 0). Nothing outside the spec is built (no model-written text, no new event). |
| II. Tested rules         | Each rule has a test written first and shown to fail with its change reverted (Polish): rating and importance, the week of a move, the three news rules, the cap, the dedupe, the held carry, the page. The count of items per closed week and per offseason is asserted as a band over simulated careers (FR-013, SC-002). Tests assert the persisted rows and what the page shows.                                                        |
| III. Code organization   | New units in their own camelCase folders (`domains/news/marketNews/`, `services/news/record*.ts`), types in `types.ts`, services under 150 lines, components under 200. No `index`, no barrel. `runAiMarket.ts` (78 lines), `applyTrade.ts` (78) and `makeOffer.ts` (77) grow by under 15 lines each.                                                                                                                                       |
| IV. Server-authoritative | The server decides which moves are news and writes the text; the client renders rows. No client-side invention. Nothing in the simulation or its seeds changes.                                                                                                                                                                                                                                                                             |
| V. Isolated environments | No migration. Tests on PGlite; the manual check on the local Supabase only.                                                                                                                                                                                                                                                                                                                                                                 |
| VI. Measured             | No new event: `news_filtered` gains the value `market` from the type set; `player_page_viewed` and `news_viewed` already count the rest (spec Measurement). `news_filters_by_type` breaks it down already, so no dashboard change and no `/sync-dashboards`.                                                                                                                                                                                |

Gate: pass before research, and again after design, with no deviation.

## Project Structure

### Documentation (this feature)

```text
specs/114-market-news/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── contracts/
│   ├── marketNewsRows.md
│   ├── marketNewsWrites.md
│   └── newsPageMarket.md
├── quickstart.md
├── checklists/
└── tasks.md
```

### Source Code

```text
packages/shared/src/types/news.ts                     # NEWS_TYPES gains 'market'

packages/league/src/domains/news/marketNews/          # new, pure
├── types.ts                                          # MarketTeam, SigningMove, TradeSide, RenewalMove
├── marketNewsThresholds.ts                           # ratings, QB step, caps
├── marketRating/marketRating.ts (+ .test.ts)         # weighted rating, importance
├── weekOfMove/weekOfMove.ts (+ .test.ts)             # the week a move carries
├── marketText/marketText.ts (+ .test.ts)             # names, lists, headline pieces
├── tradeNews/tradeNews.ts (+ .test.ts)
├── signingNews/signingNews.ts (+ .test.ts)
└── renewalNews/renewalNews.ts (+ .test.ts)

packages/league/src/repositories/news/carryHeldNews.ts   # carry rows of a finished season to the next
packages/league/src/repositories/market/readSeasonClock.ts  # status and current week of a season

packages/league/src/services/news/
├── recordTradeNews.ts                                # names, rule, insertNews
├── recordSigningNews.ts
├── recordRenewalNews.ts
├── carryHeldMarketNews.ts
└── marketNews.simulation.test.ts                     # the band over simulated careers

packages/league/src/services/market/runAiMarket.ts    # + news argument, records its signings
packages/league/src/services/market/runWeekMarket.ts  # passes seasonId and week
packages/league/src/services/market/makeOffer.ts      # records the coach's accepted signing
packages/league/src/services/market/marketNews.test.ts  # signings: AI, coach, fillers, depth
packages/league/src/services/draft/completeDraft.ts   # passes seasonId and week 0
packages/league/src/services/trade/applyTrade.ts      # records the trade
packages/league/src/services/trade/tradeNews.test.ts  # coach trade, AI proposal, declined, expired
packages/league/src/services/offseason/runOffseason.ts  # records the renewals, carries held rows
packages/league/src/services/offseason/runOffseasonNews.test.ts

packages/website/game/lib/news/newsTypeLabels.ts      # market label and filter label
packages/website/game/lib/news/weekLabel.ts (+ .test.ts)  # "Offseason" for week 0
packages/website/game/screens/newsScreen/newsScreen.tsx   # group heading and aria-label
packages/website/game/screens/newsScreen/components/newsCard/newsCard.tsx   # week label
packages/website/game/screens/newsScreen/components/newsTitle/
├── newsTitle.tsx                                     # links every player named
├── splitTitleByPlayers.ts (+ .test.ts)               # pure split of the headline
└── newsTitle.test.tsx
packages/website/game/screens/playerScreen/components/playerNews/playerNews.tsx  # week label
packages/website/game/screens/playerScreen/components/playerNews/playerNews.test.tsx   # new
packages/website/game/components/hq/weekRecap/components/recapHighlights/recapHighlights.test.tsx  # unknown type
```

**Structure Decision**: the league owns the rules and the writes, next to the code that makes each
move (the news is a consequence of the move, so it is written in the same transaction); the website
owns the labels, the "Offseason" group, the Market chip and the multi-link headline. No change to
`app/play/news/page.tsx`: it already reads `type` through `readNewsQuery`, which follows
`NEWS_TYPES`.

### Design source

The spec's Design source names no new artboard. The owner has since asked for two on the "Redzone
Boss Admin" canvas (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page "Carreira":
"News · mercado" (`NewsMarket`) and "News · mercado (phone)". The build follows them, together with
`News` and `NewsPhone` (RED-16) and `News · jogador como link (RED-103)` (`NewsPlayerLink`). They
must show what the spec says no board shows today: the Market chip, a card with two linked names,
and the "Offseason" group. This run could not open the canvas, so the copy in
`contracts/marketNewsRows.md` is a proposal (_proposal_): the first build task reads the boards and
changes the templates where they differ. The spec's Design source paragraph is not edited here.

## Complexity Tracking

No violation to record.

## Known limit

A coach move made right after a week close, before background games finish that week and the
stored week moves on, is written with the week that already closed, so it shows at once instead of
at the next close (review round 1). It is rare and harmless: the item is right, only early.
