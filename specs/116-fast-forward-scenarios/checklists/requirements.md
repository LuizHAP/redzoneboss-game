# Specification Quality Checklist: Fast-Forward a Test Career to a Scenario

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-11-28
**Feature**: [spec.md](../spec.md)

## Content Quality

- [ ] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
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

- The three open questions were decided unattended with the proposed defaults (Clarifications, Session 2026-11-28); the owner has to confirm them. The only `[NEEDS CLARIFICATION` text left is inside the verbatim copy of the Linear issue (Original Issue), which the constitution requires to stay as written.
- The "No implementation details" boxes are unchecked on purpose: steering by seed only makes sense against how seeds are derived today, so "Findings in the code" and some requirements name files and functions (`seedOf`, `finishInOneChange`, `recordWeekJob`, `dismissalReason`, `careers.fast_forward`).
- The artboards are not drawn yet (Design source names four boards on the canvas's first page). The screen's layout in this spec is a proposal until they exist and the owner sees them, before `/speckit-plan`.
- Grounded in code: `fastForwardWeek.ts`, `careerPosition.ts`, `targetReached.ts`, `fastForward/types.ts`, `fastForwardStep.ts`, `startFastForward.ts`, `fastForwardTargetSchema.ts`, `sendRunEnded.ts`, `useFastForwardRun.ts`, `careerFastForwardScreen.tsx`, `targetPicker.tsx`, `careerLabels.ts`, `snapSeed.ts`, `backgroundGameSimulationFacade.ts`, `workerUtils.ts`, `liveGameWorkerFactory.ts`, `liveSketch.ts`, `decideWeekGames.ts`, `games.ts`, `liveGames.ts`, `careers.ts`, `recordWeekJob.ts`, `dismissalRule.ts`, `jobThresholds.ts`, `advanceSeasonWeek.ts`, `dismissCareerForTest.ts`, `requirePlayer.ts`, `playerAction.ts`, `advanceSeasonStage.ts`, `closePlayoffRound.ts`, `roundResults.ts`, `playoffService.ts`, `playoffWeeks.ts`, `listCareers.ts`, `eventProperties.ts`, `eventCatalog.ts`.
- Corrected from the issue's draft: no dismissal can happen in a playoff week (Findings 7); losing every game does not dismiss the coach exactly when the grace weeks end, week 7 is only the earliest (Findings 6); calendar runs ignore a dismissal today, so the stop on a dismissal is new (Findings 8); there is no place to keep a seed variation, so keeping it is a migration or a field in the saved situation (Findings 4); "one week per server call" may not hold with attempts, so FR-010 allows a week's attempts over several calls; the event's `target` needs a `scenario` value; Wild Card losses must not risk the losing-streak rule (FR-007).
- Added to the draft: FR-012 (calendar runs unchanged), SC-006 (a failed attempt leaves nothing), the `attempts` property, the RED-134 restart as the way to get a fresh test career.
- Measurement: no new event; `admin_career_fast_forwarded` gains `scenario`, `steered_games`, `attempts` and the `scenario` target value; stays `offDashboard`.
