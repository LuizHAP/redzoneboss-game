# Specification Quality Checklist: Players on the live field for kicks

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-11-30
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

- The implementation boxes are unchecked on purpose. The issue asks the server to send the drawing and the field to draw it, so the spec names the shared type, the engine results and the files it extends, and reads for the owner and not for a non-technical reader. SC-001 and SC-006 name the engine's results for the same reason.
- The three open questions were closed on 2026-11-30 with the issue's proposed defaults, decided unattended and recorded in spec.md under Clarifications as "owner to confirm". Each says what changes if the owner overrules it.
- Design source: the artboards (`Live · Kickoff com jogadores`, `Live · Punt com jogadores`, `Live · Field goal com jogadores` and a light phone version, on the "Carreira" page of the canvas "Redzone Boss Admin") do not exist yet. They are drawn after this spec and the owner approves them before `/speckit-plan`. The phone board has no name in the issue.
- Original Issue: copied verbatim up to the draft spec; the draft in the issue's collapsible section is superseded by this spec and not copied. The milestone and any comments were not given to the spec's author.
- Corrections to the issue's draft, found by reading the code (all listed in "What the code does today"): the depth chart has no holder (`SpecialTeamsStarters` is `k`, `p`, `ls`, `kr`, `pr`), so the holder is the punter; a kickoff credits no kicker, so the depth chart's `k` is drawn; a kickoff's `returnYards` is the starting line, not a length run; a punt has no `sharedOutcome` and its touchback, fair catch and return touchdown are only in the description, so the worker's punt result must carry them (FR-009); a missed or blocked field goal hands the ball over at the line, no closer to its own goal than the 20; the extra point can be blocked; and `useSketchReplay.ts` would switch Replay to a follow-up that carries a sketch (FR-013).
- Measurement: no new event; `live_play_replayed.play_type` becomes the real type and the engagement dashboard gains a chart by `play_type`.
- Grounded in code: `playSketch.ts`, `sketchPlay.ts`, `liveSketch.ts`, `fieldStarters.ts`, `kickoff.ts`, `punt.ts`, `fieldGoal.ts`, `pat.ts`, `scoring.ts`, `nflSpecialTeamsLogic.ts`, `sharedEnginePlay.ts`, `backgroundGameSimulationFacade.ts`, `types.ts` (league), `playPath.ts`, `watchedPlayViews.ts`, `simulation.ts` (shared), `fieldHighlights.ts`, `fieldGoalScene.ts`, `useSketchReplay.ts`, `sketchTiming.ts`, `fieldVisualization.tsx`, `eventProperties.ts`, `engagementDashboard.ts`, and specs 021 and 107.
