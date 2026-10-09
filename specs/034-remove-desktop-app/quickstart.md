# Quickstart: Validating the Desktop App Removal

## 1. Nothing left (SC-001)

```bash
git grep -n -i electron -- . ':!docs/archive' ':!specs' ':!yarn.lock'
```

**Expected**: no output (25 files match before the change).

## 2. A lighter install (SC-002)

```bash
du -sh node_modules            # before the change: 844M
yarn install
du -sh node_modules
ls node_modules/electron       # must not exist
```

**Expected**: the install succeeds, `node_modules/electron` is gone, and `node_modules` is smaller.

## 3. Every gate passes (SC-003)

```bash
yarn build && yarn test && yarn typecheck && yarn lint && yarn prettier --check .
(cd packages/frontend && npx tsc --noEmit -p .)
yarn db:generate   # No schema changes
# in a folder outside the repo, with a copy of .yarnrc.yml: enableScripts true, httpTimeout 60000
```

**Expected**: all pass; `yarn db:generate` writes nothing.

## 4. The browser game (SC-004)

The user starts `yarn dev` from the worktree (agents never start it); sign in with the local
account, open the HQ and the About screen.

**Expected**: the HQ loads; About lists no desktop technology.

## 5. The launcher (FR-004)

```bash
./start-endzone.sh --help
```

**Expected**: the `web` mode is the only command-line mode (the production build is a menu option);
passing `electron` is rejected as an unknown option.
