# Specification Quality Checklist: News for Trades, Signings and Renewals

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-11-28
**Feature**: [spec.md](../spec.md)

## Content Quality

- [ ] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [ ] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [ ] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [ ] No implementation details leak into specification

## Notes

- No [NEEDS CLARIFICATION] marker is left. The owner was away, so the issue's three open questions
  were decided unattended with their proposed defaults and recorded under Clarifications, Session
  2026-11-28. The owner confirms them before `/speckit-plan`.
- The implementation boxes are unchecked on purpose. The spec names the existing files and
  functions it builds on (`league_news`, `generateWeekNews`, `applyTrade`, `makeOffer`,
  `runAiMarket`, `runOffseason`, `NewsTitle`, `newsTypeLabels`, the engagement dashboard), so it
  reads for the owner and the planner, not for a non-technical reader.
- Corrections to the issue's draft spec, found in the code: the Central has no news block since
  RED-128; `news_item_opened` does not exist, so its chart is dropped; the coach agrees renewals
  after the final, not before it; the AI renews every expiring contract, not only starters';
  `isStarter` is false on a new signing, so relevance uses the market's `startsAtPosition` rule;
  `NewsTitle` links one player only.
- Design source: no new artboard. `News`, `NewsPhone` and `News · jogador como link (RED-103)` are
  reused; `HqNews` and `HqNewsPhone` no longer apply. The canvas could not be opened in this run,
  so the artboard names come from the issue and the RED-16 and RED-103 specs. The "Offseason"
  group and a card with two linked names are not drawn.
- Grounded in code: `leagueNews.ts`, `newsRows.ts`, `generateWeekNews`, `buildWeekNews`,
  `advanceSeasonWeek`, `loadNewsPage`, `loadHubNews`, `toHubNewsItem`, `applyTrade`,
  `answerTradeProposal`, `runWeekTrades`, `careerTrades.ts`, `makeOffer`, `runAiMarket`,
  `runWeekMarket`, `completeDraft`, `planAiSignings`, `startsAtPosition`, `marketWindow`,
  `validateRenewal`, `offerRenewal`, `planCoachExpirations`, `planOffseason`, `runOffseason`,
  `openNextSeason`, `fastForwardWeek`, `newsScreen`, `newsCard`, `newsTitle`, `newsFilters`,
  `newsTypeLabels`, `playerNews`, `recapHighlights`, `hqContent.test`, the analytics catalog and
  `engagementDashboard.ts`.
- Not grounded: how a move made after the final (season status `completed`, next season not yet
  created) is held until the next season opens, since signings have no log (FR-009; the plan
  decides); that the previous release survives an unknown `market` type on every reader (FR-014;
  the plan checks); the rating thresholds and the offseason cap (the plan sets them from a
  simulated sample); and the canvas artboards themselves.
