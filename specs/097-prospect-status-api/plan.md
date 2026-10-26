# Implementation Plan: The Partner Bot Updates a Prospect's Status Through the API

**Branch**: `lpansarini/red-97-api-para-o-bot-atualizar-o-status-dos-prospectos-de-parceria` |
**Date**: 2026-10-26 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/097-prospect-status-api/spec.md`

## Summary

A new route `POST /api/admin/prospects/status`, authorized by the bot token the round route already
uses, sets one prospect's status by its X handle, with an optional note. The panel's action and the
route share one status-change function, so "same status changes nothing" and "one change per real
change" hold for both. Status changes gain a `source` (`admin` | `bot`) and a `note`; the panel shows
who made the latest change and its note. Decisions in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5, Node 24 (Vercel Fluid Compute)

**Primary Dependencies**: Next.js App Router (route handler), Drizzle ORM, zod 4

**Storage**: Supabase Postgres; one migration on `partner_prospect_status_changes`

**Testing**: Vitest, `|server|` project of the website on the PGlite test database
(`openServerTestDatabase`), React Testing Library for the panel row

**Target Platform**: the site's Next app (`packages/website`), local and redzoneboss.com

**Project Type**: web service route + admin UI in the existing monorepo

**Performance Goals**: one call per DM or reply; no throughput concern

**Constraints**: constant-time token check (FR-008); no data about other prospects in any answer
(FR-007); additive migration that the running release survives (constitution V)

**Scale/Scope**: tens of prospects per week, one bot

## Constitution Check

| Principle                        | How this plan meets it                                                                                                         | Gate |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---- |
| I. Spec-driven from Linear       | `specs/097-*` holds RED-97 verbatim; every change below maps to an FR                                                          | PASS |
| II. Tested rules                 | route, shared change, listing, panel row and migration each get tests; each new test seen failing first                        | PASS |
| III. Code organization           | camelCase files under `admin/server/prospects/`, the route as `app/**/route.ts`; services under 150 lines; types in `types.ts` | PASS |
| IV. Server-authoritative         | not a game rule; the server alone writes statuses                                                                              | PASS |
| V. Isolated envs, versioned data | one generated migration plus a backfill; nullable/defaulted columns; tested on PGlite and local Supabase only                  | PASS |
| VI. Measured features            | Measurement: none, with the reason in the spec (internal tool; the status changes are the record)                              | PASS |

Re-checked after Phase 1: unchanged.

## Design

### Shared pieces

- `admin/server/prospects/botRequest.ts`: from `receiveProspectRound`, the `not_configured` /
  `unauthorized` / size checks and `answer()`, taking the size limit as a parameter. The round route
  keeps its 256 KB limit; the status route uses 4 KB. (R5)
- `admin/server/prospects/changeProspectStatus.ts`: the transaction of today's `setProspectStatus`,
  finding the prospect by id or by handle, writing `source`, `changed_by` and `note`. Returns
  `{ ok: false, error: 'not_found' }` or `{ ok: true, changed, handle, status, statusAt }`. (R4)
- `admin/lib/prospects/statusRequestSchema.ts`: zod schema for `{ handle, status, note? }`, reusing
  `handleSchema` and `PROSPECT_STATUSES`; note trimmed, blank → null, max 500. Maps zod issues to the
  field named in the answer. (R6)

### The route

- `app/api/admin/prospects/status/route.ts` → `admin/server/prospects/receiveStatusChange.ts`:
  bot checks → read body (4 KB) → parse JSON → schema → `changeProspectStatus(…, { source: 'bot' })`
  → answer per `contracts/prospectStatusApi.md`.

### The panel

- `setProspectStatus` calls `changeProspectStatus(…, { source: 'admin', userId })`; its answer to the
  panel is unchanged.
- `listProspects` adds a lateral read of the latest change: `source`, the admin's `username`,
  `note` → `statusBy`, `statusAdmin`, `statusNote` on `ProspectRow`. (R7)
- `prospectRow.tsx` shows "desde <date> · pelo bot" / "· por <username>" and the note under the
  status. The file is 140 lines; the author and note go into a small sub-component
  `prospectRow/components/statusAuthor/statusAuthor.tsx` to keep it in shape.

### Database

- `packages/database/src/schema/partnerProspectStatusChanges.ts`: `source` (enum `admin`, `bot`,
  not null, default `admin`, check) and `note` (text, check ≤ 500). `yarn db:generate`, then append
  the backfill of R2 to the generated file. (data-model.md)

### Docs

- `CLAUDE.md` Admin area paragraph: the bot also sets statuses at `app/api/admin/prospects/status`.
- `quickstart.md` and `contracts/prospectStatusApi.md` carry the `curl` and the status table for the
  bot's prompt (FR-011).

## Project Structure

### Documentation (this feature)

```text
specs/097-prospect-status-api/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/prospectStatusApi.md
├── checklists/requirements.md
└── tasks.md            # /speckit-tasks
```

### Source Code

```text
packages/database/src/schema/
└── partnerProspectStatusChanges.ts        # source, note
supabase/migrations/
└── <timestamp>_prospect_status_source.sql # generated + backfill
packages/website/
├── app/api/admin/prospects/status/route.ts
└── admin/
    ├── lib/prospects/
    │   ├── statusRequestSchema.ts (+ test)
    │   └── types.ts                       # ProspectRow fields
    ├── server/
    │   ├── actions/setProspectStatus.ts   # calls the shared change
    │   ├── data/listProspects.ts          # latest change's author and note
    │   └── prospects/
    │       ├── botRequest.ts
    │       ├── changeProspectStatus.ts
    │       ├── receiveProspectRound.ts    # uses botRequest
    │       ├── receiveStatusChange.ts
    │       ├── statusChange.test.ts       # the route end to end
    │       └── types.ts                   # StatusAuthor, StatusChangeInput, StatusChangeOutcome
    └── screens/partnersScreen/components/
        └── prospectRow/
            ├── prospectRow.tsx
            └── components/statusAuthor/statusAuthor.tsx
```

**Structure Decision**: everything lives in the existing admin module of `packages/website` and the
database package; no new package.

## Complexity Tracking

None.
