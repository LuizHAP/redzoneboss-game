# Quickstart: validating the calibration in the database

## Prerequisites

- A worktree with `yarn install` done. No Docker and no dev server: the tests run on PGlite built from
  the migrations.

## 1. The move changed nothing

```bash
yarn test:league
yarn workspace @endzone/engine run test
```

The seeded games the suite pins (the live game snapshot, the instant game and whole-game checks, the
realism bands) pass unchanged on a calibration read from the migrated database.

## 2. The default and the migration are the same numbers

A test builds the database from the migrations, reads the 20 rows and compares each with
`DEFAULT_CALIBRATION`. It fails if one number differs, or a row is missing or extra.

## 3. A changed value moves the next games

A test sets one rate in the database (the deep pass completion rate), plays 2,000 seeded games before
and after, and checks the deep-pass completion rate moved the way the value did. Another changes the
value while a game is half played and checks that game finishes as it would have.

## 4. A bad or missing value never stops a game

Tests with a row missing, a row of the wrong type, a rate of 1.5, a negative yardage and a failed read:
each plays a game with that group's default, lists the group in `fellBack`, and logs it.

## 5. The tests do not see the database

Change a value in a local database and run `yarn test`: it passes the same. No test reads the table
except the loader's and the equality test, which build their own.

## 6. One read per game

A test counts the queries a whole simulated game makes for the calibration: one, whatever the plays.

## 7. The migration is safe

`yarn db:reset` builds the local database from the migrations with the new table and its rows. The
previous release's code, run against it (the suite at the previous commit), still plays.

## 8. Gates

`yarn typecheck`, `yarn lint`, `yarn prettier --check .`, `yarn test`, then `yarn ci:local <head>`
after the push.
