# Specification Quality Checklist: Admin Restarts Their Career From Zero, Also on the Live Site

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-11-26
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

- The three [NEEDS CLARIFICATION] markers are resolved by the owner's answers of 2026-11-26 (spec
  Clarifications): delete all of the admin's careers (FR-005); Change Team and Reset Season also open
  on the live site, with Reset Season starting the career again with the same team (FR-016) and
  Change Team deleting (FR-020), the shared-league tools staying development-only (FR-017); the tools
  sit only on the Central's panel; the confirmation is the admin's username on all three tools.
- The "No implementation details" boxes are unchecked on purpose: the feature is a data deletion, so
  the spec names the tables, the Server Action's rules and the files it builds on, which is what
  makes the isolation testable. The "non-technical" box is unchecked for the same reason (the table
  of what a career owns).
- Design source: the artboards are approved by the owner (2026-11-26), with the username and
  tag deviations listed in the spec.
- Grounded in code: the table list was read from `packages/database/src/schema/` (foreign keys of
  every table that references `careers`, `seasons`, `games`, `players`, `drafts`) and from
  `startCareer`, `endCareer`, `resetSeason`, `verifyPlayer`, `playerAction` and `rankingRows.ts`.
  RED-128's code is on `main` now (merged into this branch).
- Checked by the plan: the table list against the migrations (same 22 tables), the ranking boards
  are not cached, `game_settings.current_season_id` can block the delete if a career season were
  pinned (a test covers it). Still a guess, to measure on a full-season career: the 10-second target
  of SC-002.
- Measurement: one server event, `admin_career_restarted` with a `tool` property, `offDashboard` like
  the fast-forward's.
- Player notes: `none` (admin-only).
