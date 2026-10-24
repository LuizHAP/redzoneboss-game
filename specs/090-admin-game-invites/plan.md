# Implementation Plan: The Owner Invites, Watches and Revokes Game Access From /admin

**Branch**: `lpansarini/red-90-admin-convites-e-acessos-do-jogo-com-convite-automatico` |
**Date**: 2026-10-24 | **Spec**: [spec.md](./spec.md)

## Summary

A new `/admin` area in the site's Next app, open only to accounts in a new `admins` table. Its first
screens follow the approved design: the invites panel (totals, one row per invite with the welcome
email's state, account, franchise, games and last access, search and filters, Reenviar and Revogar)
and Convidar (paste, review, confirm). Confirming stores the invites and sends the pt-BR welcome
email through Resend's API; a Resend webhook keeps each email's delivery state. Revoking marks the
invite, and both the game's session check and the sign-up trigger stop counting it.

## Technical Context

**Language/Version**: TypeScript 5.9, Node 24 (Vercel Fluid Compute)

**Primary Dependencies**: Next.js 16.1 (App Router, `cacheComponents`), React 19.2, Drizzle ORM,
`@supabase/ssr`, zod 4, React Email (`@react-email/components` 1.0.12, `@react-email/render`
2.1.0, moved to runtime dependencies), Tailwind 3. Resend through `fetch`, no SDK.

**Storage**: Supabase Postgres: new `admins` and `welcome_emails`, `game_invites` gains `invited_by`
and `revoked_at` (see [data-model.md](./data-model.md)).

**Testing**: Vitest: PGlite `server` project (extended to `admin/server/**`), jsdom `game` project
(extended to the admin screens), `site` project for `lib/emails`, `app/admin` and the proxy.

**Target Platform**: redzoneboss.com on Vercel; local stack for development.

**Project Type**: web application (monorepo, `packages/website` + `packages/database`).

**Performance Goals**: a game snap keeps its query count (the revoked check rides on
`verifyPlayer`'s existing join). A 100-email confirmation finishes in one Resend call.

**Constraints**: no emails in the repository; nothing reaches the real Supabase from a developer
machine; no email leaves a developer machine (no `RESEND_API_KEY` locally); Vercel settings are the
owner's call (`RESEND_WEBHOOK_SECRET`).

**Scale/Scope**: tens to a few hundred invites; one admin today.

## Constitution Check

| Principle                                | Check                                                                                                                               | Status |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------ |
| I. Spec-driven                           | Spec from RED-90 with the issue verbatim; every file below maps to an FR.                                                           | Pass   |
| II. Tested rules                         | Each FR has a test that fails without it (quickstart lists them); full suites before commit.                                        | Pass   |
| III. Code organization                   | `admin/` mirrors `game/`; camelCase, no index files, types in `types.ts`, size limits.                                              | Pass   |
| IV. Server-authoritative simulation      | Not touched; the snap path only gains a join condition.                                                                             | Pass   |
| V. Isolated environments, versioned data | Two migrations generated from the Drizzle schema; the trigger change is a new migration; the stub of `auth.users` gains one column. | Pass   |

Re-checked after Phase 1: no change.

## Project Structure

### Documentation (this feature)

```text
specs/090-admin-game-invites/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/adminInterface.md
└── tasks.md            # /speckit-tasks
```

### Source Code

```text
packages/database/src/
├── schema/admins.ts, welcomeEmails.ts            # FR-001, FR-008
├── schema/gameInvites.ts                         # invited_by, revoked_at (FR-007, FR-011)
└── testing/supabasePlatformStubs.ts              # auth.users.last_sign_in_at (FR-003)
supabase/migrations/
├── <ts>_admin_invites.sql                        # generated
└── <ts>_revoked_invite_cannot_sign_up.sql        # require_game_invite with revoked_at (FR-011)
packages/backend/src/db/localAccount/             # the local account becomes an admin (FR-012)
packages/website/
├── proxy.ts                                      # /admin without session → 404 (FR-002)
├── app/admin/layout.tsx, page.tsx
├── app/admin/invites/page.tsx, new/page.tsx, welcome-email/route.ts
├── app/api/webhooks/resend/route.ts              # FR-008
├── lib/emails/authEmail/                         # optional lang, fallbackText, footer
├── lib/emails/welcomeEmail/welcomeEmail.tsx      # FR-009
├── admin/server/session/                         # verifyAdmin, requireAdmin
├── admin/server/actions/                         # adminAction, inviteEmails, resendWelcome, revokeInvite
├── admin/server/data/                            # listInvites, inviteTotals
├── admin/server/email/                           # sendWelcomeEmails (Resend), welcomeStatus rank
├── admin/server/webhook/                         # verifyResendSignature, applyWelcomeEvent
├── admin/lib/reviewPastedEmails.ts               # shared by screen and action (FR-006)
├── admin/components/adminSidebar/                # FR-013
├── admin/screens/invitesScreen/, inviteScreen/   # FR-003..FR-006, FR-010, FR-011, FR-013
└── game/server/session/verifyPlayer.ts           # counts only unrevoked invites (FR-011)
```

**Structure Decision**: `packages/website/admin/` with the `@admin/*` alias, the same shape as
`game/` (R8).

## Phases

1. **Database**: schema, migrations, stub column, trigger migration; tests that a revoked invite
   cannot sign up and that `verifyPlayer` says not invited.
2. **Admin gate**: `verifyAdmin`, `requireAdmin`, `adminAction`, proxy for `/admin`, layout and
   sidebar; tests for non-admin, no session and admin.
3. **Welcome email**: `AuthEmail` props, `welcomeEmail`, preview route; render test that the
   account emails' HTML is unchanged and the welcome email has the approved text and link.
4. **Invite flow**: `reviewPastedEmails`, `sendWelcomeEmails` (msw-mocked Resend), `inviteEmails`
   action; tests for new / repeated / revoked / invalid / race / provider failure / no key.
5. **Panel**: `listInvites` and totals over PGlite fixtures (account, career, completed games of the
   career team and of others), screens with search, filters, Reenviar and Revogar.
6. **Webhook**: signature check and forward-only status; tests with a signed fixture.
7. **Local account admin**, docs (CLAUDE.md line on `/admin`), full gates, browser check of both
   screens against the design at desktop and phone width.

## Owner steps (outside the code)

- Add himself to `admins` in the SQL Editor after the migration reaches the real project.
- Approve creating the Resend webhook and setting `RESEND_WEBHOOK_SECRET` in Vercel.
- Paste the first wave's SQL (R6), generated in the scratchpad.

## Complexity Tracking

No constitution deviations.
