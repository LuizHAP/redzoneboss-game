# Specification Quality Checklist: Retention: Guided First Game on the First Visit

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

- No [NEEDS CLARIFICATION] marker is left. The owner was away, so thirteen gaps were decided
  unattended with the most conservative reading and recorded under Clarifications, Session
  2026-11-28. The owner confirms them before `/speckit-plan`.
- The implementation boxes are unchecked on purpose. The spec names the real elements the trail
  points to (`down-chip`, `caption-text`, `BroadcastControls`), the events and their properties,
  the files to remove and the dashboard file, because those are the requirements: "each step tied
  to the real element", "remove the dead code", "the events exist". For the same reason it reads
  for the owner, not for a non-technical reader.
- Blocked on design: the artboards listed under Design source are not drawn. The copy in FR-005,
  FR-014 and FR-015 is a draft until they are.
- Not grounded in the code: the issue's "como chamar a jogada". The player calls no plays; the
  server calls them all except the player's 4th-down decisions. Step 2 is rewritten to describe
  that (Clarifications).
- Not grounded yet: that the game can hold before the first snap without a race.
  `proceedToGamePlay` schedules the first snap before React renders, so the plan must show where
  the hold goes (FR-003).
- Existing accounts are marked done by the migration (FR-012). If the owner wants the two lost
  accounts of the diagnosis to see it, that decision changes FR-012 only.
- Grounded in code: the live game page, `getGamePage`, `LiveGameScreen`, `LiveGameBroadcast`,
  `useLiveGameBroadcast`, `useCoinTossCeremony`, `useGameEngine` (`startGame`,
  `proceedToGamePlay`), `reopenedGame`, `executePlayAsync` (4th-down prompt), `BroadcastControls`,
  `PlayCaption`, `ScoreboardClock`, `PauseModal`, `TacticalDecisionToasts`,
  `useGameKeyboardShortcuts` and `gameKeyDownHandler`, `onboarding.tsx`, `gameShell.tsx`, the four
  components in `game/components/onboarding/` and their tests, `tutorialContent.ts` and the
  `data-tutorial-target` attributes, `profileScreen.tsx`, `resetTutorial.ts`, `updateSettings.ts`,
  the `users` and `user_settings` schemas, `playerAction.ts`, `helpScreen.tsx`, `accountMenu.tsx`,
  `tutorialEventProperties.ts`, `eventCatalog.ts`, `tutorialEvents.test.ts`,
  `retentionFunnelDashboard.ts` and `chartQueries.ts`, and the Linear issue with its comment.
