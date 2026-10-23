# Implementation Plan: Redzone Boss Account Emails With the Brand

**Branch**: `lpansarini/red-88-emails-de-conta-com-a-marca-do-redzone-boss` | **Date**: 2026-10-23 |
**Spec**: [spec.md](spec.md)

## Summary

- `@react-email/components` 1.0.12 and `@react-email/render` 2.1.0 as website dev dependencies (the
  full `react-email` CLI, with its preview server, is left out).
- `packages/website/lib/emails/authEmail/authEmail.tsx`: the shared layout (wordmark, dark card with
  a red top line, heading, paragraphs, red button with the wordmark's amber stripe, link spelled
  out, footer). `authEmails.tsx`: the four emails with their subjects. `renderAuthEmail.ts`:
  `render` + `pretty`.
- `scripts/writeAuthEmails/writeAuthEmails.ts` (`emails:auth`) writes `supabase/templates/*.html`;
  `supabase/config.toml` names each template and subject for the local stack.
- `public/brand/wordmark-email.png`: the white wordmark at 720 px, shown at 220 px.
- `lib/emails/authEmails.test.ts`: the committed HTML equals the render, the link and wordmark are
  in each, the config names each template with its subject.

## Owner steps after the deploy

For each template in Authentication → Emails → Templates of the real project: paste the subject and
the whole content of `supabase/templates/<name>.html`, save, then ask for a password reset to see it.
