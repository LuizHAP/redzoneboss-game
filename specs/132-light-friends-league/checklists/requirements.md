# Specification Quality Checklist: Light League, Friends Group by Code with a Group Ranking

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-11-29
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

- Three `[NEEDS CLARIFICATION]` markers are left on purpose, each with a proposed default: (a) the
  founder's decision "light league before the real league" (RED-20) is unconfirmed; (b) the entry
  is on the Central or on a "Grupos" tab; (c) the cleanup rule for abandoned groups. The owner
  answers them before `/speckit-plan`.
- The implementation boxes are unchecked on purpose. The issue itself asks for RLS, an access
  test, named events and a reuse of the coach ranking, so the spec names the existing files it
  builds on (`career_game_points`, `readPointBuckets`, `buildBoards`, `loadRankingBoards`,
  `AccountOriginCapture`, the analytics catalog, `playerAction`, `careerTabs`). For the same reason
  it reads for the owner, not for a non-technical reader.
- Design source: no artboard was given and I could not open the canvas "Redzone Boss Admin" to see
  whether any exists. Seven boards on page "Carreira" are needed before the plan (list, create,
  join by code, group ranking, owner management, invite landing, error states).
- Decided by default, not by the issue (all in Assumptions, owner may change them): the code format
  (8 characters, no look-alikes), the attempt limit (5 wrong in 15 minutes, locked 15 minutes, per
  account), the group name length (3 to 30), the owner's handover when they leave, that every
  member sees the code, that a removed member may join again, that the group ranking ignores the
  public-ranking switch, and the UTM campaign value (the group's id).
- Copy is Portuguese as requested, while the career bar and the Central are English. Flagged in
  Assumptions.
- The privacy text needs a line about the group (FR-026). The founder approves its wording, as
  with RED-130's account origin, which is still switched off (`ACCOUNT_ORIGIN_ENABLED = false`).
- Grounded in code: `careerPoints.ts`, `users.ts`, `rankingRows.ts`, `buildBoards.ts`,
  `loadRankingBoards.ts`, `types/ranking.ts`, `app/ranking/page.tsx` and layout,
  `accountOriginSwitch.ts`, `eventProperties.ts`, `eventCatalog.ts`, `engagementDashboard.ts`,
  `featureCatalog.ts`, `usersPolicy.test.ts`, `seasonCards.ts`, `createSeasonCard.ts`,
  `playerAction.ts`, `requirePlayer.ts`, `careerTabs.tsx`, `careerPaths.ts`, `gamePaths.ts`,
  `privacySections.ts`, and specs 019, 128, 130, 133 and 140.
- Not grounded: whether the canvas has any of the boards; that `buildBoards` can list a zero-point
  member (today it drops them, so the plan must change or wrap it without changing the public
  ranking); that the join's 20-member and 3-group limits can be enforced by one transaction with
  the row lock pattern of `lockAccount`; and where RED-20's founder decision is recorded.
