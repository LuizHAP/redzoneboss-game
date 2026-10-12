# Quickstart: validating the demo league

Run from `.worktrees/red-57`. The agent never starts the dev servers. Steps 4 to 7 use the user's
stack, running this branch's code.

## 1. Gates

Run each through `rtk proxy` and judge it by its exit code:

- `yarn install --immutable`;
- `yarn typecheck`, `yarn lint`, `yarn lint:arch` and `yarn prettier --check .`;
- `yarn build` and `yarn test`.

The suites include:

- the real-mark check: 0 hits on the demo league, hits on injected marks and on the real league;
- the team-name helper, in both the real and the city-only case;
- the demo script on an in-memory database: the rows renamed, the ids and counts unchanged, and the
  same result when it runs twice;
- the league identity read, including its fallback to the real names.

## 2. The real league is unchanged (FR-011, SC-004)

On a local database without the demo, with the game flag on, open the Central and the franchise
choice. Team names, AFC/NFC and the season read as before this branch. The existing test suites,
which assert the real names, pass unchanged.

## 3. The demo stays local (FR-002)

- `git diff origin/main -- supabase/migrations` shows one new migration: the `league_identity`
  table with the real values. It holds no demo value.
- With `DATABASE_URL` pointing outside this machine, `yarn db:demo-league` refuses to run and
  exits 1.

## 4. Load the demo (user's ok first: it changes the shared local database)

```bash
yarn db:demo-league     # prints the counts and the reminders
```

Then the user restarts the backend, running this branch's code.

## 5. The Central with the demo (SC-002)

Open the Central and record the real marks found. The expected count is 0:

- every team shows its city alone, with a demo abbreviation and its real colors;
- the conferences read Red and Blue ("Blue · North Division", "Blue North");
- the Central and the career bar show the user's franchise with the demo identity (FR-010).

## 6. The site preview (FR-012, SC-005)

1. The agent drives the browser and the user signs in. Open `/jogar/dashboard` at 1440×1180 in
   dark mode, with the Next dev badge and the payroll block hidden, as in RED-55.
2. Check every visible text against the real-mark lists, then take the screenshot.
3. Save it as `packages/website/public/hqPreview.webp` (a new name; see T029).
4. Zoom-check it.
5. On the site's home page (`localhost:3000/`), the preview is sharp.

## 7. Restore (SC-003)

```bash
yarn db:reset
```

Then the user restarts the backend. The real league is back exactly as the migrations build it, and
the game flag is off again.

## 8. After the merge

The automatic publish (RED-58) puts the new preview on redzoneboss.com. The live check passes, and
the home page shows the sharp Central.
