# Specification Quality Checklist: Injuries in Games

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
  were decided unattended with the issue's proposed defaults, plus two more (what a "starter" is,
  and that an injury belongs to a career). All five are under Clarifications, Session 2026-11-28.
  The owner confirms them before `/speckit-plan`.
- The implementation boxes are unchecked on purpose. The spec names the existing files it builds
  on (engine hooks, `advanceSeasonWeek`, `lineupStrength`, the news rules, the Roster components,
  the analytics catalog), because the issue asks for a seeded engine rule and the correction of the
  draft depends on them. It reads for the owner, not for a non-technical reader.
- Design source: three artboards on the "Redzone Boss Admin" canvas, page "Carreira": "Roster ·
  lesões", "Roster · jogador lesionado" (both with a phone version) and "Jogo · lesão no lance a
  lance". The news story has no board and reuses the existing item.
- Corrections to the issue's draft: the engine already declares `enableInjuries`, `injury` and the
  `injury` event type (all unused); the injury draw needs its own salted generator because live
  games seed each snap; the replacement of a missing starter exists only in the field sketch, not
  in the engine; `lineupStrength` reads `isStarter` marks first; news types are a typed list and
  a label map that must grow; injuries belong to careers.
- RED-114 adds the `market` news type on its own unmerged branch; both edit `NEWS_TYPES` and
  `newsTypeLabels.ts`.
- Not grounded: the play-by-play component, the fast forward's path to the week's games, and the
  per-play chance that meets SC-001. The plan checks them.
