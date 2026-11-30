# Specification Quality Checklist: Ideas Board with Votes and Status, Inside the Game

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

- The three `[NEEDS CLARIFICATION]` markers were closed on 2026-11-30 with the spec's proposed
  defaults, recorded in spec.md under Clarifications, "Session 2026-11-30 (owner's delegation)": (a)
  the entry point is an "Ideias" item in the account menu, not a career tab; (b) the author sees their
  own pending and declined ideas, with the reason, on `/play/ideas/mine`; (c) declined ideas count
  toward the 3 per rolling 7 days. The owner can overrule any of them before the build.
- The implementation boxes are unchecked on purpose. The issue itself asks for a unique constraint,
  an atomic count, RLS, `adminAction`, named events and a fixed tie-break, so the spec names the
  existing files it builds on, and reads for the owner and not for a non-technical reader.
- Design source: the canvas "Redzone Boss Admin" is not reachable from this account, so the 25 boards
  are drawn locally in `specs/141-ideas-board/artboards/`, as `specs/132-light-friends-league` did, and
  named in spec.md's Design source. The admin boards use a dark maroon sidebar with a light content
  area, the admin's own look. The wording the boards added beyond FR-027 is adopted or listed in the
  plan's `contracts/copy.md`.
- Decided by default, not by the issue (all in Assumptions or Clarifications): the entry in the
  account menu, the author's own list, anonymous as the default author choice, minimum lengths (title
  3, description 10), decline reason up to 200 characters, a rolling 7-day window, every idea counted whatever its
  outcome, voting closed on "Feito", the board capped at 100, no cache by default, the author's
  choice of name final, decline allowed on an approved idea, the admin seeing the username of an
  anonymous author, and the author's own vote allowed.
- RLS: the issue says "read only what is approved, write by the user and the admin". The CTO review
  asks for no open read, so both tables carry RLS with no policy and the rule lives in the server
  functions, proven by an access test (FR-021). Flagged as a reading of the two texts.
- The RED-139 comment was received as a summary, not verbatim. Recorded as such in Original Issue.
- Merge order with RED-132 (PR #143) is described in Assumptions: both add lines to the same
  analytics and navigation files; RED-132 also adds `requireSessionPlayer` and `allowBusy`, which
  this spec reuses or adds identically (FR-028).
- Grounded in code: `playerAction.ts`, `requirePlayer.ts`, `adminAction.ts`, `approveProspect.ts`,
  `setFeatureFlag.ts`, `adminSidebar.tsx`, `adminFrame.tsx`, `adminPaths.ts`, `users.ts`,
  `admins.ts`, `seasonCards.ts`, `usersPolicy.test.ts`, `createSeasonCard.ts`, `seasonCardRows.ts`,
  `gamePaths.ts`, `playScreens.ts`, `careerBar.tsx`, `careerPaths.ts`, `accountMenu.tsx`,
  `eventProperties.ts`, `eventCatalog.ts`, `featureCatalog.ts`, `engagementDashboard.ts`,
  `verifyPlayer.ts`, `mayPlay.ts`, and specs 126 and 132 (the latter read in `.worktrees/red-132`).
