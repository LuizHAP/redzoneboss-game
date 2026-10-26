---
description: 'Tasks for the prospect status API'
---

# Tasks: The Partner Bot Updates a Prospect's Status Through the API

**Input**: `specs/097-prospect-status-api/` (spec, plan, research, data-model, contracts, quickstart)

**Tests**: required by constitution II. Each new test is written first and seen failing.

Paths are under `packages/website/` unless they start with `packages/` or `supabase/`.

## Phase 1: Setup

- [x] T001 Set `PROSPECTS_API_TOKEN` in the worktree's `.env.development.local` if missing, for the
      local checks of `quickstart.md`

## Phase 2: Foundational (blocks every story)

- [x] T002 Add `source` (`admin` | `bot`, not null, default `admin`, check) and `note` (text, check
      `char_length(note) <= 500`) to `packages/database/src/schema/partnerProspectStatusChanges.ts`,
      exporting the source values like `prospectStatuses`
- [x] T003 Run `yarn db:generate` and append to the generated file in `supabase/migrations/` the
      backfill of research R2 (`source = 'bot'` where the prospect's `source = 'bot'` and
      `changed_by is null`); commit the drizzle `meta/` changes with it
- [x] T004 Migration test in `packages/database/src/` (next to the existing migration tests): an
      old-style insert without `source` reads `admin`; a bot-round `new` row with a null author reads
      `bot` after the backfill; a 501-character note is refused
- [x] T005 Extract `admin/server/prospects/botRequest.ts` from `receiveProspectRound.ts` (not
      configured, unauthorized with the constant-time compare, body size limit as a parameter,
      `answer()`), and make `receiveProspectRound.ts` use it; `prospectRound.test.ts` stays green
- [x] T006 Write `admin/server/prospects/changeProspectStatus.ts` (data-model "A status change"):
      prospect by id or handle, author `{ source: 'admin', userId }` | `{ source: 'bot' }`, note,
      one transaction, conditional update; its types in `admin/server/prospects/types.ts`
- [x] T007 Make `admin/server/actions/setProspectStatus.ts` call `changeProspectStatus` with the
      admin as author, its answer to the panel unchanged; extend `admin/server/prospects/pipeline.test.ts`
      so an admin's change records `source: 'admin'` and the admin (FR-010)

**Checkpoint**: the panel works as before, on the shared rule.

## Phase 3: User Story 1 - The bot records where a prospect stands (P1) 🎯 MVP

**Goal**: `POST /api/admin/prospects/status` changes a prospect's status as the bot.

**Independent Test**: a call with the token, `@BearsSofrencia` and `dm_sent` moves `bearssofrencia`
from `new` to `dm_sent` with one change by the bot; repeating it changes nothing.

- [x] T008 [P] [US1] Write `admin/lib/prospects/statusRequestSchema.ts` (+ `statusRequestSchema.test.ts`):
      `handle` via `handleSchema`, `status` from `PROSPECT_STATUSES`, `note` trimmed, blank → null,
      max 500; a helper naming the first bad field
- [x] T009 [US1] Write the route test `admin/server/prospects/statusChange.test.ts` first, against
      `receiveStatusChange` on the PGlite database: `new` → `dm_sent` with time and one `bot` change
      (US1 AS1), the same call twice (AS2, SC-004), a note kept (AS3), `@BearsSofrencia` (AS4)
- [x] T010 [US1] Write `admin/server/prospects/receiveStatusChange.ts` per
      `contracts/prospectStatusApi.md` (bot checks with a 4 KB limit → JSON → schema →
      `changeProspectStatus` as the bot → 200 with `changed`, `handle`, `status`, `statusAt`)
- [x] T011 [US1] Add `app/api/admin/prospects/status/route.ts` calling `receiveStatusChange`

**Checkpoint**: the bot can move a prospect.

## Phase 4: User Story 2 - The owner sees that the bot made the change (P1)

**Goal**: the panel shows who made the latest change and its note.

**Independent Test**: after the bot's change the row reads "desde <date> · pelo bot" and the note;
after an admin's, "· por <username>".

- [x] T012 [US2] Extend `admin/server/prospects/pipeline.test.ts`: the listing gives `statusBy`,
      `statusAdmin` and `statusNote` of the latest change, `null` with no change
- [x] T013 [US2] Add `statusBy`, `statusAdmin`, `statusNote` to `ProspectRow` in
      `admin/lib/prospects/types.ts` and read them in `admin/server/data/listProspects.ts` with a
      lateral subquery on the latest change and the admin's `username`
- [x] T014 [US2] Write `admin/screens/partnersScreen/components/prospectRow/components/statusAuthor/statusAuthor.tsx`
      ("pelo bot" / "por <username>", and the note) and use it under the status in
      `admin/screens/partnersScreen/components/prospectRow/prospectRow.tsx`
- [x] T015 [US2] Extend `admin/screens/partnersScreen/partnersScreen.test.tsx`: a bot change with a
      note and an admin change render as US2 AS1–AS3; update any `ProspectRow` fixtures with the
      new fields

**Checkpoint**: the owner sees the bot's work in the panel.

## Phase 5: User Story 3 - Refusals (P2)

**Goal**: every bad call is refused distinctly and writes nothing.

**Independent Test**: each refusal of the contract table, with the tables unchanged.

- [x] T016 [US3] Extend `admin/server/prospects/statusChange.test.ts`: 503 without the token
      configured, 401 without a bearer and with a wrong one, 413 over 4 KB, 400 `body` for non-JSON,
      400 `handle` / `status` / `note`, 404 for an unknown handle; the prospect and its changes are
      the same before and after each (FR-007, SC-003)

**Checkpoint**: the route is safe to expose.

## Phase 6: User Story 4 - The bot's instructions (P3)

- [x] T017 [US4] Check that `contracts/prospectStatusApi.md` matches the built answers and add the
      line about the status route to the Admin area paragraph of `CLAUDE.md`

## Phase 7: Polish

- [x] T018 Full suites of every touched workspace (`yarn test`), `yarn typecheck`, `yarn lint`,
      `yarn prettier --check .`
- [ ] T019 Run `quickstart.md` section 2 against the local site (curl, panel, refusals) and record
      the evidence at the end of this file
- [ ] T020 OpenQodex review, then the PR titled "RED-97: API para o bot atualizar o status dos prospectos de parceria" after `yarn ci:local` passes on the pushed head

## Dependencies

- Phase 2 blocks everything: T002 → T003 → T004; T005, T006 → T007.
- US1 (T008–T011) needs T005 and T006. US2 (T012–T015) needs T002/T003 and T007. US3 (T016) needs
  US1. US4 after US1–US3.

## Parallel opportunities

- T008 (schema) alongside T005/T006.
- US2's T013–T015 alongside US1 once Phase 2 is done (different files).

## Implementation strategy

MVP is US1 + US2 together: the bot moves prospects and the owner sees it. US3 hardens the same
route before the PR; US4 is documentation already drafted in the contract.

## Evidence (2026-10-26)

- **Gates (T018)** on the worktree, by exit code: `yarn typecheck` 0, `yarn lint` 0,
  `yarn prettier --check .` 0, `yarn test` 0 (website 1,807, shared 939, league 506, engine 545,
  database 28, backend 695).
- **Seen failing first**: the route test (module missing), the listing test, the panel test, the
  bot round's first change as `bot` (it read `admin` before `storeProspects` named the source), and
  the migration test with the backfill taken out.
- **Found while building**: `storeProspects` wrote the first `new` of a bot round without a source,
  so it would have read `admin` like the old rows the backfill fixes; it now writes `bot`.
- **T019 not run**: no Redzone dev server was running (ports 3000 and 3001 free) and agents never
  start them, and the local database needs `yarn db:reset` for the migration. The owner runs
  `quickstart.md` section 2; the route test covers the same calls on the test database.
