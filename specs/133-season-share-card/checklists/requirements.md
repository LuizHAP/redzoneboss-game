# Specification Quality Checklist: Season-End Share Card with a Tracked Link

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
- The implementation boxes are unchecked on purpose. The issue itself names `next/og`,
  `ImageResponse`, the UTM values, the events and the tests, so the spec and the success criteria
  name them, together with the files they touch. The spec reads for the owner, not for a
  non-technical reader.
- **Blocked on design**: no artboard exists yet. The five artboards listed under Design source are
  drawn on the "Redzone Boss Admin" canvas, page "Carreira", and approved before the plan.
- **Account origin**: the card page mounts RED-130's capture, which stays behind
  `ACCOUNT_ORIGIN_ENABLED = false`. Until the founder's privacy text turns it on, a signup from a
  card is attributed by PostHog's first-visit source only, not on the account. The acceptance line
  "mantém a origem até o cadastro" holds in PostHog today and on the account only after the switch.
- Grounded in code: `closePlayoffRound`, `advanceWeek`, `watchRound`, `sendSeasonTransition`,
  `startNextSeason`, `WeekGameCard`, `SeasonCompleteView`, `hqContent`, `SeasonHonors`,
  `HubSeasonResult`, `team_stats`, `recordLabel`, `playoffFinishLabel`, `ROUND_NAMES`,
  `loadRankingBoards`, `rankingRows`, `app/ranking`, spec 057 and `demoTeams.ts`, `findRealMarks`,
  `readRealMarks`, `teamNames.ts`, `accountOriginCapture`, `accountOriginSwitch`,
  `readAccountOrigin`, `readCampaign`, `shortLinks`, `proxy.ts`, `robots.ts`, `sitemap.ts`,
  `gameAvailability`, `vercel.json`, `siteShell` fonts, `tailwind.config.ts`, `public/brand`,
  `deleteCareers`, `recordWeekJob`, the analytics catalog, `trackEvent`, `captureServerEvent` and
  the dashboard types.
- Not grounded: that `next/og` renders under Vitest (the image test may need to go through Next's
  request handling), and how Vercel's CDN copy of a deleted image is purged. The plan settles both.
- Beyond the issue: `card_deleted` (fourth event), the creation limit and the owner's controls on
  the card page. Each is in Clarifications for the owner to confirm.
