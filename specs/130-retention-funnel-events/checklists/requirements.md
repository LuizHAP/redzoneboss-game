# Specification Quality Checklist: Retention Funnel: Usage Events and First-Visit Origin on the Account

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

- No [NEEDS CLARIFICATION] marker is left. The owner was away, so nine gaps were decided
  unattended with the most conservative reading and recorded under Clarifications, Session
  2026-11-28. The owner confirms them before `/speckit-plan`.
- The implementation boxes are unchecked on purpose. This is analytics work: the event names,
  their properties, `trackEvent`, `captureServerEvent`, `playSnap`, `sendBeacon`, PostHog's
  `$initial_utm_source` and the catalog tests are the requirements themselves, so the spec and the
  success criteria name them. For the same reason the spec reads for the owner, not for a
  non-technical reader.
- The origin on the account ships switched off (FR-012). With today's policy nothing covers it, and
  the issue forbids changing the policy without the founder. The draft policy text is in
  Assumptions, marked PENDING FOUNDER. Until it ships, User Story 4 stores and sends nothing, and
  SC-003's "switch on" half is proven by tests only.
- The tutorial events are defined but not sent (FR-020): the tutorial is disabled
  (`game/lib/onboarding.tsx`) and its overlay is mounted nowhere. RED-129 sends them.
- Grounded in code: read the analytics catalog and its tests, `trackEvent`, `captureServerEvent`,
  `postHogProvider`, `gameAnalytics`, the three layouts that load PostHog, `lib/campaign/*`,
  `campaignCapture`, `app/api/signup/route.ts`, the privacy policy sections, `verifyPlayer`,
  `countNewAccount`, `completeOAuthSignIn`, `auth.tsx` `signUp`, the `users` schema,
  `executePlayAsync`, `requestSnap`, `playSnap`, `kickoff`, `sendGameFinished`, `executeLivePlay`,
  `onboarding.tsx`, `tutorialContent.ts`, the dashboards and `chartQueries.ts`, and the Linear
  issues RED-127, RED-129 and RED-131.
- Not grounded: that `posthog-js` 1.320.0 sets `$initial_utm_source` on identified persons with
  the current configuration. The plan checks it, since the funnel's split by source depends on it.
- Design source: none. No screen changes and no artboard was given.
