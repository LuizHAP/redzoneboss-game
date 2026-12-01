# Specification Quality Checklist: Open Sign-up in Portuguese, Protected Against Abuse

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-11-28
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

- No [NEEDS CLARIFICATION] markers: the owner was away, so every open scope decision was taken with the conservative default and recorded under Clarifications, Session 2026-11-28, as "decided unattended; owner to confirm". Eight of them: the protection layers, Turnstile over hCaptcha, the career limit values (5 per account per 24 h, 200 per hour game-wide, admins exempt), no language selector, the game screens staying English, "Jogar" changing emphasis only, a cleanup plan that deletes nothing, and the emails pasted by the founder.
- The implementation boxes are unchecked on purpose. The spec names files, Supabase error codes, config keys and events, because the decisions depend on them: the sign-up runs in the browser straight to Supabase (so a per-IP limit in the site's code would be bypassed), the career copy is in `startCareer`, and the provider rule already lives in `readOAuthProviders`. Some success criteria name the local stack and test files for the same reason.
- Deviation from the orchestrator's suggestion: no app-level per-IP sign-up limit. The browser calls Supabase's sign-up directly with the public key, so a limit in the site's server would not stop a script. The per-IP limit is Supabase Auth's own; the game adds limits on career creation, which only its server performs.
- Design source: no artboard exists. Two are required before the plan builds the stories that change the layout: the site header and top section with "Jogar" primary (User Story 5) and the CAPTCHA widget on the three forms (User Story 6). The account screens change words only; the owner may still want them drawn.
- Measurement: two new events (`career_limit_reached` on the server, `auth_error_shown` in the browser, with the reason it is a browser event), the reused `link_clicked` for the game button, and two new charts on "Redzone · Aquisição".
- Grounded in code: the four account screens, `oauthButtons`, `oauthErrorText`, `signUpErrorText`, `auth.tsx`, `passwordReset.ts`, `signInWithProvider.ts`, `readOAuthProviders`, `readConnectedProviders`, `completeOAuthSignIn`, `app/play/page.tsx`, `proxy.ts`, `opensWhileClosed.ts`, `lib/rateLimit.ts`, `supabase/config.toml`, `lib/emails/authEmails.tsx` and its test, `startCareer`, `copyBaseSchedule`, `chooseCareerTeam`, `endCareer`, `chooseTeam`, the `handle_new_user` trigger, `siteHeader`, `topSection`, `gameButton`, `siteCopyPtBr`, `privacySections.ts`, and the analytics catalog and acquisition dashboard. Base counts (2,536 base players, 256 base games, 32 teams) read from the local database on 2026-11-28.
- Not verified, only read: that the confirmation link lands on the sign-in screen signed out (FR-018), and that the local Supabase enforces the per-IP sign-up limit (FR-007). Both are quickstart checks.
- Player notes: no `none` line, players see the change. Home highlight: none.
