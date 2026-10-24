# Tasks: Redzone Boss Account Emails With the Brand

- [x] T001 React Email dev dependencies in `packages/website`
- [x] T002 `AuthEmail` layout and the four emails in `packages/website/lib/emails`
- [x] T003 `emails:auth` script rendering `supabase/templates/*.html`; templates named in `supabase/config.toml`
- [x] T004 Wordmark PNG in `packages/website/public/brand/wordmark-email.png`
- [x] T005 `authEmails.test.ts` (fails on a stale template: checked by editing a component without rendering)
- [x] T006 Previews of the four emails for the owner
- [ ] T007 Gates, OpenQodex, push, PR, `yarn ci:local`
- [ ] T008 After the deploy: the owner pastes the four templates and checks a password reset
- [x] T009 Dark mode (owner, 2026-10-23): Gmail and Outlook on phones invert the email's dark background
      but not its images, so the white wordmark on a transparent background disappeared. The PNG now
      carries its own dark rounded background at the same 720×141 and the same URL, so the templates
      pasted in the dashboard keep working; `wordmarkEmail.test.ts` fails on a transparent one
