# Tasks: The Concurrent Snap Test Finishes Under Load

- [x] T001 Find the cause with phase timings alone and under load (research D1, D2)
- [x] T002 `testDatabase.test.ts`: a second database applies no migration; a new database starts
      from the migrations' data (the first fails on today's code: `exec` called 23 times)
- [x] T003 `testDatabase.ts`: the migrated dump built once, kept on disk by key, loaded by every
      database after that
- [x] T004 Revert check: without T003 the first test fails (23 `exec` calls), with it both pass;
      also run with no template file (builds it) and with one (loads it)
- [x] T005 `yarn test` green: 269 files, 1,667 tests, 2 min 12 s (4 min 45 s before, with a loop of
      the snap test beside it); the snap test inside it 9.9 s → 3.3 s, its file 53 s → 16 s
- [x] T006 Beside the main checkout's full suite (old code, load 30–33): five runs in a row, 4.5,
      4.9, 4.1, 3.8 and 5.0 s (8.6–10.7 s before at a similar load). The exact failure, side by
      side at load 52–61: the main checkout's backend suite (old code) timed out on this test at
      53 s; this branch's full suite passed it in 21.9 s and all 690 backend tests, though Vitest
      itself reported "Timeout calling onTaskUpdate" (its worker RPC, no test failed) at that load
- [ ] T007 Gates, OpenQodex, push, `yarn ci:local`, PR
