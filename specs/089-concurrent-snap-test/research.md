# Research: The Concurrent Snap Test Finishes Under Load

Measured on 2026-10-24 in `.worktrees/red-89` at 38a4a160, on the 10-core machine shared with the
owner's other sessions.

## D1. It is slowness, not a hang

The issue's lead was a deadlock between the two `executeLivePlay` calls on PGlite's single
connection. PGlite 0.4.6 runs every `query`, `exec` and `transaction` through one mutex
(`_runExclusiveTransaction`); queries made through the transaction's `tx` skip it. So a read made
outside the transaction waits for the other request's transaction to end, but the transaction never
waits for a read outside it, and the queue always drains. A real deadlock would need code inside
`db.transaction` to query through `this.db`, and that path would hang every run, alone too.

The measurements agree. With phase timings added to the test:

| Load average | first database | both requests | B after A | second database | single request | total |
| ------------ | -------------- | ------------- | --------- | --------------- | -------------- | ----- |
| ~3 (alone)   | 1,101 ms       | 631 ms        | 13 ms     | 852 ms          | 286 ms         | 2.9 s |
| 36           | 2,822 ms       | 1,171 ms      | 34 ms     | 2,181 ms        | 691 ms         | 6.9 s |
| 42           | 2,547 ms       | 1,059 ms      | 17 ms     | 1,707 ms        | 512 ms         | 5.8 s |

The second request always finishes a few ms after the first (it waits for the first transaction,
then answers from the saved snap). Six loop runs beside a full `yarn test` took 8.6–10.7 s, and the
test took 9.9 s inside that full suite. A second full suite on top roughly triples that, which
matches the three timeouts at 30 s.

## D2. Where the time goes: two databases built from every migration

`createTestDatabase` builds a fresh PGlite and runs all 23 files of `supabase/migrations` (1.8 MB,
the real rosters included) on every call. This test calls it twice (the pair and the reference
single request), so about two thirds of its time is migrations. Every one of the 134 calls in 105
test files pays the same cost.

Measured against loading a copy of an already migrated database (`dumpDataDir` then
`new PGlite({ loadDataDir })`, what PGlite's own `clone()` does):

| Load average            | run the migrations | load the dump (42.5 MB) |
| ----------------------- | ------------------ | ----------------------- |
| ~33 (after a suite)     | 650–900 ms         | 121–146 ms              |
| 36 (full suite running) | 3.5–5.0 s          | 0.5–0.9 s               |

## D3. The copy has to live on disk

Vitest gives every test file a new process (three files printed three pids, each with a fresh
`globalThis`), so a copy kept in memory only helps the second database of the same file. The first
call in each process builds the database once, dumps it to
`os.tmpdir()/endzone-test-database/<key>.tar`, and every later call, in any process or worktree,
loads that file.

- **Key**: sha256 of the platform stubs, every migration file (name and content) and the PGlite
  version. A new or changed migration, or a PGlite upgrade, builds a new file. Two worktrees with
  different migrations keep different files.
- **Races**: workers that start together and find no file each build one (as today) and write it to
  a temporary name, then rename it into place; the rename is atomic, so a reader never sees half a
  file.
- **Cleanup**: old keys are left in the system temp folder, which macOS clears after three days
  unused. Each file is 42.5 MB.
- **Alternatives rejected**: a Vitest `globalSetup` in every workspace config (four configs plus the
  website's projects, for the same result); raising the timeout or retrying the test (hides the
  cost, and the spec rules it out); dropping the reference database from the test (weakens what it
  proves).
