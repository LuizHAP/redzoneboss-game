# Specification Quality Checklist: AI Teams Fire Their Coaches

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
- [x] Success criteria are technology-agnostic (no implementation details)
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

- The three open questions of the issue were decided unattended with the proposed defaults (Clarifications, Session 2026-11-28); the owner has to confirm them. The only `[NEEDS CLARIFICATION` text left is inside the verbatim copy of the Linear issue (Original Issue), which the constitution requires to stay as written.
- The "No implementation details" and "non-technical" boxes are unchecked on purpose: the rules are job and news rules that only make sense against the code, so the requirements and "Findings in the code" name the thresholds, files and functions that make each one testable.
- Corrected from the issue's draft: a coach who takes a new team starts at 50, not 60 (`JOB_START.NEW_TEAM`, `acceptJobOffer.ts`, the Fired screen's offer card). The AI replay still starts at 60. Added from the code: the Black Monday half of `dismissalReason` must be split from the streak rule (FR-002); an employed offer cannot reuse `career_job_offers` or `career_dismissals` because `verifyPlayer` locks a career with an open dismissal on the Fired screen (FR-010); firing news cannot pass through `buildWeekNews` because of its 12-item cut (FR-006); the move has one door, the season's completion in `advanceSeasonWeek`, before `runOffseason` (FR-013); the career-deletion lists (FR-016); a Central agenda row (FR-011).
- Not verified: SC-001's band of 3 to 8 firings per season could not be measured here (Findings 10). The plan has to simulate seasons before it settles the thresholds.
- Grounded in code: `advanceSeasonWeek.ts`, `recordWeekJob.ts`, `dismissalRule.ts`, `jobThresholds.ts`, `gameTrust.ts`, `jobSecurity.simulation.test.ts`, `loadTeamStrength.ts`, `acceptJobOffer.ts`, `writeDismissal.ts`, `offerChoice.ts`, `careerJob.ts`, `leagueNews.ts`, `buildWeekNews.ts`, `newsRows.ts`, `news.ts`, `newsTypeLabels.ts`, `newsFilters.tsx`, `closePlayoffRound.ts`, `runOffseason.ts`, `fastForwardWeek.ts`, `verifyPlayer.ts`, `agendaRules.ts`, `deleteJobAndPressRows.ts`, `deleteSeasonRows.ts`, the analytics catalog.
- Measurement: three new server events, one feature name, engagement dashboard charts. Design source: four artboards on the "Redzone Boss Admin" canvas, Carreira page, to be drawn before the plan.
