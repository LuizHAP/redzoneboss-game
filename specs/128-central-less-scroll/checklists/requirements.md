# Specification Quality Checklist: Central With Less Scrolling, Blocks on the Right Tabs

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-11-26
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

- The three [NEEDS CLARIFICATION] markers are resolved by the owner's answers of 2026-11-26 (see
  "Clarifications" in the spec): existing tabs, not sub-tabs inside the Central (FR-001); News and
  Job become career-bar tabs (FR-013); the press conference stays on the Central while pending and is
  recorded on the Job page afterwards (FR-008).
- The "No implementation details" boxes are unchecked on purpose: this is a restructuring of
  existing screens, so the spec names the components and the snapshot fields it moves. The
  success criteria name `yarn` commands and the FR-012 table rows (SC-004, SC-007) for the same
  reason.
- Design source: the artboards are on the canvas and the owner approved them as they are on
  2026-11-26. The sub-tabs board (CentralAlt) is rejected. The spec still leaves the strip's look,
  the column layout and the press question's form to them.
- Contradictions with the issue, found in the code: News and Job are not tabs of the career bar (they
  open under the HQ tab); the first tab is labelled "HQ"; the press conference has no screen but the
  Central; `RecentResults` and the calendar's Results tab are the same list; the roster-over-limit
  warning exists only in `DraftBlock` (and only while the draft is complete and untrimmed).
- Not verified in code, left to the plan: whether the Renewals and Draft screens show the best player
  leaving, the rookie payroll and the top pick; whether the Free agents tab shows the total; how
  the Playoffs tab shows the live and final counts of the round; whether `chartQueries.ts` can
  filter `feature_used` by a prefix; the 1440×900 fit of the three areas (a browser check on the
  build, against the artboards).
- Measurement: no new event; one new feature (`central.roster_cut`), removals of the features and
  the event that lose their sender, one new chart, two changed. The Limit line says what the owner
  cannot see (the scroll itself).
- The site's `hqPreview.webp` goes stale; recorded as an assumption, not as work.
- This spec does not carry `**Player notes**: none` (the change is visible) or a Home highlight.
