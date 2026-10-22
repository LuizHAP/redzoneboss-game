# Tasks: Game Reads That Never Answer Behind the Supabase Pooler

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[quickstart.md](./quickstart.md)

**Tests**: required (constitution II): the bug fix ships with a test that reproduces the failure.

## Phase 1: User Story 2 - The failure cannot come back unnoticed (P2, built first)

The test comes first so it can be seen failing before the fix.

- [x] T001 [US2] Add the Postgres stand-in `packages/website/game/server/testing/silentPostgres.ts`:
      a TCP server that lets a client connect and answers its queries with empty results until told to
      go silent, then counts the queries it receives without answering (research D3). It also fails
      everything it held at the end, so the client gives up and the test closes (postgres.js otherwise
      keeps retrying the queued queries).
- [x] T002 [US2] In `packages/website/game/server/db/database.test.ts`, add the test: the game's
      connection, opened by `getDatabase()` with the real `createDatabase` against the stand-in, sends
      the franchise screen's three reads at once and the server has received exactly one of them
      before answering (FR-001, FR-004).
- [x] T003 [US2] Run the new test before the fix and record that it fails, with the count of
      queries in flight.
  - 2026-10-21: fails in 267 ms, `expected 2 to be 1`: two queries in flight.

## Phase 2: User Story 1 - Every game page answers in production (P1)

- [x] T004 [US1] Add `max_pipeline: 0` to `POOLER_OPTIONS` in
      `packages/website/game/server/db/database.ts`, with the reason in its comment (FR-001, FR-002),
      and `max_pipeline` to `DatabaseOptions` in `packages/database/src/types.ts`; update the options
      test in `database.test.ts`. Record T002's test passing with it and failing again with only the
      option reverted.
  - 2026-10-21: with the fix the file's 5 tests pass; with only the option reverted the new test
    fails again, `expected 2 to be 1`.
- [x] T005 [US1] Run the website suite (`yarn workspace @endzone/website test`), `yarn typecheck`,
      `yarn lint` and `yarn prettier --check .` (FR-003).
  - 2026-10-21: website 227 files, 1483 tests passed; database 2 passed; typecheck, lint and
    prettier clean. postgres.js's type definitions leave `max_pipeline` out although
    `src/index.js` reads it, so `DatabaseOptions` adds it to the picked options.
- [x] T006 [US1] Run quickstart.md against the spare Supabase with the pooler on and record the
      rounds with the fix, with it reverted, and directly (FR-005, SC-001).
  - 2026-10-21, Supavisor 2.9.12, `createDatabase` with the options read from `database.ts` and
    the franchise screen's three Drizzle reads:
    - pooler, with the fix: 30/30 rounds of the three reads and 30/30 rounds of 10 parameterless
      reads, worst round 7 ms;
    - pooler, `max_pipeline` removed: no answer in 5 s on the first round;
    - direct (port 58422), with and without the fix: 30/30 and 30/30, worst round 3–4 ms.

## Phase 3: Delivery

- [x] T007 Review with the openqodex skill, commit, push, open the PR `RED-84: <title>`, and run
      `yarn ci:local` on its head.
  - 2026-10-21: PR #48, openqodex passed with no findings, `local-ci` green on 935852d8 (the first
    run hit a backend test's 30 s timeout under load; alone it passed in 2.5 s). Merged as
    027fb992 and deployed; the franchise screen answered, every live snap failed (research D5).
- [ ] T008 After the merge and the owner's deploy, the owner turns the `game` flag on; check
      `/play/franchise` with a team chosen and the production logs for 300 s timeouts (SC-002).

## Dependencies

T001 → T002 → T003 → T004 → T005, T006 → T007 → T008.

## Phase 4: Transactions on the one-query connection (2026-10-21, after PR #48 went live)

- [x] T009 In `database.test.ts`, add the test: a transaction on the game's real connection
      against the stand-in returns, and afterwards one query is in flight (FR-006).
  - 2026-10-21: fails before the patch with both production errors (`setting 'onclose'`, then an
    unhandled `reading 'queue'`).
- [x] T010 Patch postgres.js 3.4.9 with `yarn patch` so `execute` always calls `onexecute`
      (research D5); the three workspaces that depend on it take the patched package.
  - 2026-10-21: `database.test.ts` 6/6.
- [x] T011 Play a whole live game through the spare Supabase's pooler with the patch, alone and with
      three connections reading at once (FR-006).
  - 2026-10-21: kickoff 470–562 ms, 143 snaps to a 28-16 final, snap p50 24–28 ms, p95 47–55 ms,
    max 214–262 ms; the three readers 30/30 rounds each, worst 8 ms (franchise) and 20 ms (10
    parameterless). Four games of the same week at once: `deadlock detected`, directly too
    (research D5, outside this fix).
- [x] T012 Run the full gates, review with openqodex, open the follow-up PR and run `yarn ci:local`.
  - 2026-10-21 (recorded on RED-11's branch): `yarn test` green (website 1,484, backend 688),
    typecheck and lint clean; OpenQodex review `20261021-124500-689875a76f62` passed with no
    findings; PR #49 with `local-ci` green on baf50fd8, merged as 562404a2 at 12:56 UTC. T008 stays
    open until the owner plays in production after the deploy.
