# Implementation Plan: The Concurrent Snap Test Finishes Under Load

**Branch**: `lpansarini/red-89-teste-de-snap-repetido-ao-mesmo-tempo-estoura-30-s-sob-carga` |
**Date**: 2026-10-24 | **Spec**: [spec.md](spec.md) | **Research**: [research.md](research.md)

## Summary

The test is slow, not stuck (research D1): two databases built from every migration take two
thirds of its time, and load multiplies that. `createTestDatabase` builds the migrated database
once, keeps its dump on disk keyed by the migrations' content, and loads it for every database
after that (D2, D3). The live game code and the test's assertions stay as they are.

- `packages/database/src/testing/testDatabase.ts`: `migratedTemplate()` returns the dump, from
  memory, else from `os.tmpdir()/endzone-test-database/<key>.tar`, else by running the stubs and
  migrations on a throwaway PGlite and writing the file (temporary name, then rename).
  `createTestDatabase` opens `new PGlite({ loadDataDir })` from it; the one-database-at-a-time
  close and the `seed` / `referenceData` options keep working as before.
- `packages/database/src/testing/testDatabase.test.ts`: a second database applies no migration
  (fails on today's code, where every call runs them all), and a new database starts from the
  migrations' data, not from the previous database's writes.

## Constitution Check

- **II. Tested Rules**: the bug fix ships with a test that fails without it (the migration count),
  and the snap test keeps every assertion.
- **III. Code Organization**: one file changed and one test added in `packages/database/src/testing`;
  the helper stays well under 150 lines.
- **IV. Deterministic Simulation**: no game code changes; the copy holds the same rows the
  migrations write.
- **V. Isolated Environments**: tests still run on in-memory PGlite built from `supabase/migrations`;
  the dump only caches that build.

## Verification

- The new tests, with the fix reverted (fail) and applied (pass).
- `yarn test` green; suite time before and after.
- The snap test five times in a row while another worktree's full suite runs, each under 10 s
  (SC-001, SC-002).
