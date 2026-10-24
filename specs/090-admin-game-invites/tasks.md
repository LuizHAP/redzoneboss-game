# Tasks: The Owner Invites, Watches and Revokes Game Access From /admin

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/adminInterface.md](./contracts/adminInterface.md)

**Tests**: required (FR-014, constitution II). Each test is shown to fail with its change reverted.

Paths are relative to `packages/website/` unless they start with `packages/`, `supabase/` or `specs/`.

## Phase 1: Setup

- [x] T001 Add the `@admin/*` alias to `tsconfig.json`, `vitest.config.ts` (and the `server`
      project's include `admin/server/**/*.test.ts`, the `game` project's include
      `admin/**/*.test.{ts,tsx}` minus `admin/server/**`) and `eslint.config.mjs`'s
      `import/internal-regex`
- [x] T002 Move `@react-email/components` and `@react-email/render` to `dependencies` in
      `package.json` and run `yarn install`

## Phase 2: Foundational (blocks every story)

- [x] T003 Add `invited_by` and `revoked_at` to `packages/database/src/schema/gameInvites.ts`, create
      `packages/database/src/schema/admins.ts` and `packages/database/src/schema/welcomeEmails.ts`
      (status check, index), export them from `schema.ts`, run `yarn db:generate`
- [x] T004 Write a migration replacing `public.require_game_invite()` to count only invites with
      `revoked_at is null` in `supabase/migrations/<ts>_revoked_invite_cannot_sign_up.sql`
- [x] T005 [P] Add `last_sign_in_at timestamptz` to the `auth.users` stub in
      `packages/database/src/testing/supabasePlatformStubs.ts`
- [x] T006 [P] Schema tests in `packages/database/src/schema/adminInvites.test.ts`: `admins` and
      `welcome_emails` unreadable through the data API roles, status check refuses unknown values
- [x] T007 Create `admin/server/session/verifyAdmin.ts` (cached; session subject → admin row with
      name and email), `admin/server/session/requireAdmin.ts` (`notFound()` on null) and
      `admin/server/session/types.ts`
- [x] T008 Create `admin/server/actions/adminAction.ts` and `types.ts`: verify admin first
      (`not_found`), then zod-parse (`invalid_input`), map `ActionRefusal`, `refresh()` on success
- [x] T009 Tests in `admin/server/session/verifyAdmin.test.ts` and
      `admin/server/actions/adminAction.test.ts` (PGlite): no session, non-admin, admin

## Phase 3: User Story 4 — Only admins reach /admin (P1)

**Independent test**: open `/admin` with no session, a player's session and an admin's session.

- [x] T010 [US4] Extend `proxy.ts` with `/admin` and `/admin/:path*`: without a session cookie,
      rewrite to `/404` with status 404 (and the action-not-found answer for a Server Action); with one,
      go on; `/play` keeps its rules. Tests in `proxy.test.ts`
- [x] T011 [US4] Create `app/admin/layout.tsx` (Oswald, noindex, sidebar with the count) and
      `app/admin/page.tsx` (redirect to `/admin/invites`), guarded by `requireAdmin`
- [x] T012 [P] [US4] Create `admin/components/adminSidebar/adminSidebar.tsx` (+ `types.ts`,
      `components/signOutButton/signOutButton.tsx` using the browser Supabase client, landing on `/`)
      per the design: RB badge, Convites with count and current mark, Abrir o jogo, Sair, account
- [x] T013 [US4] Page tests in `app/admin/layout.test.tsx` and `app/admin/page.test.tsx`: non-admin
      gets not found, admin gets the sidebar data

## Phase 4: User Story 1 — Invite and the welcome email goes out (P1)

**Independent test**: paste a new, an invited and an invalid email, confirm, see one invite and one
email.

- [x] T014 [P] [US1] Give `lib/emails/authEmail/authEmail.tsx` optional `lang`, `fallbackText` and
      `footer` props (types in `types.ts`) with today's English as defaults; `authEmails.test.ts` keeps
      the account emails' HTML unchanged
- [x] T015 [US1] Create `lib/emails/welcomeEmail/welcomeEmail.tsx` with the approved pt-BR text,
      subject and link, and `welcomeEmail.test.ts` (text, link, no reply-to in the send shape, pt-BR
      lang)
- [x] T016 [P] [US1] Create `admin/lib/reviewPastedEmails.ts` (+ `types.ts`) and its test: separators,
      case, duplicates, invalid, revoked → restore, already invited, cap of 100
- [x] T017 [US1] Create `admin/server/email/sendWelcomeEmails.ts` (+ `types.ts`): Resend batch with
      permissive validation and idempotency key, single send for one, `failed` "email not configured"
      without `RESEND_API_KEY`; tests with msw in `sendWelcomeEmails.test.ts`
- [x] T018 [US1] Create `admin/server/actions/inviteEmails.ts` (+ data writes in
      `admin/server/data/storeInvites.ts`): transaction storing new and restored invites with
      `sending` rows, send, record `sent`/`failed`; tests: new stored and emailed once, repeated neither,
      two racing confirmations email once, provider failure keeps the invite, non-admin does nothing
- [x] T019 [US1] Create `admin/screens/inviteScreen/inviteScreen.tsx` (+ sub-components for the
      review list and the welcome card, `types.ts`) and `app/admin/invites/new/page.tsx`; screen test:
      review chips and counts, confirm button names the count, result message
- [x] T020 [US1] Create `app/admin/invites/welcome-email/route.ts` serving the rendered email to an
      admin only, with a test

## Phase 5: User Story 2 — Where each invitee stands (P1)

**Independent test**: fixtures in every state, compare rows and totals with the database.

- [x] T021 [US2] Create `admin/server/data/listInvites.ts` (+ `types.ts`) and
      `admin/lib/inviteTotals.ts`; PGlite tests: inviter or outside the panel, latest welcome email,
      account, franchise, games of the career team only, last access, totals skip revoked
- [x] T022 [US2] Create `admin/screens/invitesScreen/invitesScreen.tsx` with sub-components
      (totals, toolbar with search and filters, table rows with state chips, footer count) and
      `app/admin/invites/page.tsx`; screen tests for search, each filter and the footer
- [x] T023 [US2] Create `admin/server/webhook/verifyResendSignature.ts`,
      `admin/server/webhook/applyWelcomeEvent.ts` and `app/api/webhooks/resend/route.ts`; tests: 503
      without secret, 401 bad or old signature, forward-only status, unknown id 200

## Phase 6: User Story 3 — Resend or revoke (P2)

**Independent test**: resend records a new email; revoke refuses the account's next game request.

- [x] T024 [US3] Create `admin/server/actions/resendWelcome.ts` and
      `admin/server/actions/revokeInvite.ts` with PGlite tests (revoked or unknown invite → not_allowed)
- [x] T025 [US3] Count only unrevoked invites in `game/server/session/verifyPlayer.ts`; tests in
      `verifyPlayer.test.ts` (revoked → not invited) and a sign-up trigger test for a revoked email
- [x] T026 [US3] Wire Reenviar and Revogar (with the in-page confirmation and the flag note) in the
      invites screen's row actions; screen test

## Phase 7: Polish

- [x] T027 Make the local account an admin in
      `packages/backend/src/db/localAccount/createLocalAccount.ts` and `setUpLocalAccount.ts`, with its
      test
- [x] T028 [P] Add `/admin` to `CLAUDE.md`'s architecture notes and `RESEND_WEBHOOK_SECRET` to
      `.env.example`
- [x] T029 Full gates: `yarn test`, `yarn typecheck`, `yarn lint`, `yarn prettier --check .`; prove
      each new test fails with its change reverted
- [x] T030 Browser check of `/admin/invites` and `/admin/invites/new` on the local stack at 1440 px and
      390 px against the design; run quickstart's local steps

## Dependencies

Setup → Foundational → US4 → US1 → US2 → US3 → Polish. US1 and US2 share only the schema and the
gate; US3's screen part needs US2's screen.

## Parallel examples

- T005, T006 beside T003/T004.
- T012 beside T010/T011; T014 and T016 beside each other.

## Implementation strategy

MVP is Foundational + US4 + US1: the owner can invite from the panel. US2 adds the list, US3 the
controls. One PR for the whole issue.
