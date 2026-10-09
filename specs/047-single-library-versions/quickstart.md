# Quickstart: Validating One Version of Each Library

Run from the RED-47 worktree. Judge every command by its exit code: rtk filters test, Prettier and
grep output, so run gates through `rtk proxy` when the output matters.

## 1. Gates (FR-006, SC-003)

```bash
yarn install --immutable
yarn lint && yarn prettier --check . && yarn typecheck && yarn test && yarn build
(cd packages/frontend && npx tsc --noEmit -p .)
```

**Expected**: every command exits 0; `eslint-legacy-debt.json` gains no entry; `git diff main --
'*.test.ts' '*.test.tsx'` shows type annotations and imports only, never a changed `expect`.

Two backend tests are known flakes on `main` (research R8): "keeps QB sneaks for short yardage"
(about 1 run in 30) and the `matchEngine` "No possession established" sweep (30 s timeout under
load). If one fails, rerun that file alone; never loosen it.

## 2. One version per library (SC-001)

```bash
node -e '
const libs = ["react","react-dom","@types/react","@types/react-dom","zod","tailwind-merge",
  "lucide-react","@supabase/supabase-js","@radix-ui/react-slot"];
const ws = ["frontend","backend","shared","website"].map((w) => require(`./packages/${w}/package.json`));
for (const lib of libs) {
  const v = new Set(ws.flatMap((p) => [p.dependencies?.[lib], p.devDependencies?.[lib]]).filter(Boolean));
  console.log(lib, [...v].join(" "), v.size === 1 ? "ok" : "MORE THAN ONE");
}'
```

**Expected**: one exact version per line, `ok` on all nine. `yarn why react` and `yarn why zod`
list each workspace on that version; the transitive copies of research R2 are expected.

## 3. One tree (FR-002, SC-002)

```bash
grep -c hoistingLimits packages/website/package.json             # 0
ls packages/website/node_modules | grep -xE 'react|react-dom|next|zod|@supabase'   # nothing
du -sh packages/website/node_modules                              # about 16 MB, was 524 MB
```

**Expected**: what is left in that folder is Yarn's ordinary nesting of conflicting versions
(research R2).

## 4. Shared validation (FR-004)

```bash
yarn workspace @endzone/shared run test
git log --oneline -- 'packages/shared/src/schemas/*.test.ts' packages/shared/package.json
```

**Expected**: the parity tests pass. The log shows them committed before the zod bump, and
`git diff <that commit> -- 'packages/shared/src/schemas/*.test.ts'` is empty, so the zod 3
results are the reference, unchanged (research R5). With `partialWithoutDefaults` reverted, the
update-schema cases fail by returning zeros.

## 5. The game in the browser (FR-003, SC-004)

Agents never start the dev servers. Before the switch, take reference screenshots of HQ, roster,
schedule, standings and a live game from the stack the user runs on `main`. Then the user stops
that stack and runs `yarn dev` from this worktree (one stack at a time). Sign in with the local
account in `playwright-cli -s=red47` and go through:

1. HQ, roster, schedule and standings: each loads with no console error and matches its reference.
2. Start a live game: plays arrive, the scoreboard and the field highlights move, "Simulate
   instantly" finishes it. Don't click Continue to Next Week.
3. The Filter icon in the live game's play-by-play, the roster filters and the records screen
   (research R6): it shows the new rounded funnel, and that is the only change.
4. The Button `gradient` variant on login, signup and home, and the team cards' hover border
   (research R6): the same as the reference.

**Expected**: no error and no visible change other than the Filter icon. Afterwards the user moves
the stack back to `main`.

## 6. The website and a local signup (FR-005, SC-005)

With the local values in `.env.development.local`, start the site from this worktree on a free
port and sign up with a test email:

```bash
cd packages/website && npx next dev -p 3100
```

**Expected**: the home page matches redzoneboss.com in both languages; the signup shows the
confirmation and the row is in the local `public.newsletter_signups`; a repeated email gets the
same answer as before. Stop the server and delete the test row.

After the merge, publishing the site is the user's step: `yarn deploy:website`, then a look at
redzoneboss.com.
