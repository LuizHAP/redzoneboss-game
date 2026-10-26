# Research: The Partner Bot Updates a Prospect's Status Through the API

What the code does today, read on 2026-10-26 from `main` at 8358b1cb:

- The bot's round arrives at `app/api/admin/prospects/route.ts` → `receiveProspectRound`
  (`admin/server/prospects/`): 503 without `PROSPECTS_API_TOKEN`, a constant-time bearer check
  (`holdsToken`, sha-256 of both sides + `timingSafeEqual`), a 256 KB body limit, then
  `addProspectRound` with `{ source: 'bot', addedBy: null }`.
- An admin changes a status with the server action `setProspectStatus` (`admin/server/actions/`): in
  one transaction it updates `partner_prospects.status`/`status_at` only when the status differs
  (`ne(status, next)` in the `where`) and inserts a `partner_prospect_status_changes` row with
  `changed_by = admin.userId`. Same status: nothing is written, the stored `status_at` is returned.
- `storeProspects` records each new prospect's first change (`new`) with `changed_by = addedBy`,
  which is `null` for the bot's rounds. So today a `null` author already means "the bot" for those
  rows, but nothing says so.
- The panel (`admin/screens/partnersScreen`, row `prospectRow.tsx`) shows the status select and
  "desde <status_at>"; `listProspects` reads only `partner_prospects`. No history or author is shown.
- `handleSchema` (`admin/lib/prospects/prospectRoundSchema.ts`) already trims, drops a leading `@`
  and lowercases, then checks X's rule `^[a-z0-9_]{1,15}$`.

## R1. The address and the method

- **Decision**: `POST /api/admin/prospects/status` with a JSON body `{ handle, status, note? }`, in
  `app/api/admin/prospects/status/route.ts`.
- **Rationale**: it sits next to the round route the bot already calls, with the same token and the
  same kind of call (a POST with JSON), which is the easiest thing to put in the bot's prompt. The
  handle can carry an `@`, awkward in a path.
- **Alternatives**: `PATCH /api/admin/prospects/<handle>` (more REST-like, but a dynamic segment and a
  method the bot does not use yet); a field on the round route (mixes two jobs and its answer).

## R2. Recording that the bot made the change

- **Decision**: a new column `partner_prospect_status_changes.source` with the values `admin` and
  `bot`, not null, default `admin`. The migration backfills `bot` on the first change of each prospect that came from a bot round: status `new`, no author, and the prospect's earliest change. A later change with no author belongs to an admin whose account was deleted (`on delete set null`), so it stays `admin`.
- **Rationale**: `changed_by` points to a user and the bot is not one; a `null` author alone is
  ambiguous (a deleted admin also becomes `null` through `on delete set null`). An explicit source
  reads plainly in the panel and in SQL. The default keeps the running release working until the
  deploy: its inserts don't name the column and get `admin`, which is right for the action and only
  wrong for a bot round landing in that window (harmless: it is the prospect's first `new`).
- **Alternatives**: a bot user row in `users` (fake account, auth side effects); a boolean
  `by_bot` (same thing, less readable); leaving `changed_by` null (ambiguous, see above).

## R3. The note

- **Decision**: a nullable column `partner_prospect_status_changes.note` (text), at most 500
  characters, checked by the request schema and by a database check constraint. Kept only on the
  change it came with; a call that changes nothing keeps no note.
- **Rationale**: the note belongs to the moment (the reply, the e-mail given), so it lives with the
  change, not in `partner_prospects.notes`, which holds the bot's research notes from the round.
- **Alternatives**: appending to `partner_prospects.notes` (mixes research and conversation, grows
  unbounded); a separate notes table (no need for more than one note per change).

## R4. One rule for the panel and the bot

- **Decision**: move the transaction of `setProspectStatus` into one server function,
  `changeProspectStatus(db, { prospect, status, note, author })` in `admin/server/prospects/`,
  where `prospect` is an id (panel) or a handle (bot) and `author` is
  `{ source: 'admin', userId }` or `{ source: 'bot' }`. It returns `not_found`, or
  `{ changed, status, statusAt }`. The action and the route both call it.
- **Rationale**: FR-004/FR-005 say "the same rule as the panel"; one function makes that true by
  construction, including the race behaviour (the conditional update lets only one of two equal
  calls write).
- **Alternatives**: a second copy of the transaction in the route (two places to keep equal).

## R5. Authorizing the bot

- **Decision**: extract the configuration and token checks of `receiveProspectRound` (503
  `not_configured`, 401 `unauthorized`, constant-time compare, body size limit and the JSON
  `answer`) into `admin/server/prospects/botRequest.ts`, used by both routes.
- **Rationale**: FR-008 asks for the same check; sharing it avoids a weaker copy. The status body
  limit is 4 KB (a handle, a status and a 500-character note fit with room).
- **Alternatives**: duplicating the 15 lines (drift risk on a security check).

## R6. Answers

- **Decision**: 200 `{ changed: boolean, handle, status, statusAt }`; 400
  `{ error: 'invalid', field: 'handle' | 'status' | 'note' | 'body' }`; 401 `{ error:
'unauthorized' }`; 404 `{ error: 'not_found' }`; 413 `{ error: 'too_large' }`; 503 `{ error:
'not_configured' }`. Details in `contracts/prospectStatusApi.md`.
- **Rationale**: one distinct answer per refusal of FR-007, with the field the bot got wrong and
  nothing about other prospects. The token is checked before the body is read, so an unauthorized
  caller learns nothing about handles.

## R7. Showing the author in the panel

- **Decision**: `listProspects` reads, for each prospect, its latest status change (a lateral
  subquery ordered by `created_at desc`) with its `source`, the admin's `username` when `source =
'admin'`, and its `note`. The row shows "desde <date> · pelo bot" or "· por <username>", and the
  note below it when present. A prospect with no recorded change shows only the date, as today.
- **Rationale**: FR-009 asks for the latest change only (spec assumption); the index
  `partner_prospect_status_changes_prospect_idx (prospect_id, created_at)` serves the lateral read.
- **Alternatives**: a history drawer with every change (out of scope by the spec).

## R8. Measurement

- **Decision**: no events, as the spec's Measurement section says: an internal tool, and the status
  changes are themselves the record. `catalogCoverage.test.ts` is unaffected (no new event).
