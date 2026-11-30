# Specification Quality Checklist: Sign-up Source Links for Prospects Off X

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

- The three [NEEDS CLARIFICATION] markers were closed on 2026-11-30 with the spec's own proposed
  defaults (the owner delegated routine decisions): a readable `ref` from the handle; the origin
  is not added to the browser's `newsletter_signup` event; no policy wording change. The last two
  stay as PENDING OWNER APPROVAL notes under Open Questions; nothing in the spec changes the form,
  the list or the policy.
- The implementation boxes are unchecked on purpose. This is an internal admin tool and an
  attribution feature: the `ref`, the UTM names, `listSignupSources`, `newsletter_signups.source`
  and the PostHog properties are the requirements themselves, and the reader is the owner.
- Grounded in code: `listSignupSources.ts`, `listProspects.ts`, `signupSourcesScreen.tsx`,
  `app/admin/partners/links/page.tsx`, `queueCard.tsx`, `queueChanges.ts`, `prospectRow.tsx`,
  `prospectRoundSchema.ts`, `prospectIdentity.ts`, `pipeline.test.ts`, `lib/campaign/*`,
  `campaignCapture.tsx`, `app/api/signup/route.ts`, `savePartnerApplication.ts`,
  `signupForm.tsx`, `siteCopyPtBr.ts`, `privacySections.ts`, `postHogProvider.tsx`,
  `eventProperties.ts`, `eventCatalog.ts`, `acquisitionDashboard.ts`, the `partner_prospects`
  migration, and specs 123, 125, 126 and 130.
- PostHog property names were checked in `posthog-js` 1.320.0 (`node_modules`): the event property
  is `utm_source` (no `$`), plus `$session_entry_utm_source` and `$initial_utm_source`. The spec's
  first draft wrote `$utm_source`; it was corrected. What PostHog does with them in Redzone's
  project cannot be seen locally and is listed in the plan.
- Design source: no new artboard is needed (admin screens that already have artboards get a block,
  a button and data); the spec says so.
- Not verified: how the owner handles prospects that already have a `ref` set by hand in Supabase
  (assumed: reused as they are).
