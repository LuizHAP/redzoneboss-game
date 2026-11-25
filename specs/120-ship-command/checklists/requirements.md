# Specification Quality Checklist: `yarn ship` Merges the Pull Request and Publishes the Site

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-11-25
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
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
- [x] No implementation details leak into specification

## Notes

- This is a maintainer tool, so the spec names the systems the issue fixes as constraints (`gh`,
  GitHub's `local-ci` status and `Supabase Preview` check, `yarn deploy:website`). They are scope
  boundaries from the issue, not design choices; how the command is written is left to the plan.
- The three open questions were answered by the owner on 2026-11-25 and are in the spec's
  Clarifications: `yarn ship` runs `yarn ci:local` itself when the head has none (and never a
  second one at the same time on the machine), it deletes the remote branch, and it refuses a pull
  request that is behind main. A red `local-ci` is refused without a re-run. Conflicts are refused
  without a question.
- Design source: no screen and no artboard, terminal output only.
- Measurement: no event, because it is a maintainer tool outside the game and the site.
- Beyond the issue's text, the spec adds (kept by the owner): re-running after a stopped merge, a check that main did
  not move before the deploy, and a pre-merge check of the Vercel link. All three follow from
  `scripts/deployWebsite.sh` (it always takes `origin/main`, never waits locally, and needs the
  link)
- No script under `scripts/` has a test today; FR-019 asks for the first one, and the plan must
  say where it runs in `yarn test`.
