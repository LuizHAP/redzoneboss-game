# Quickstart: Checking the Game's Reads Behind the Supabase Pooler

The suite's test (`database.test.ts`) proves the connection keeps one query in flight. This
checks the same reads against a real Supavisor once, before the PR (FR-005, research D4).

## 1. A spare Supabase with the pooler on

Never the owner's stack (544xx) or `yarn ci:local`'s (564xx). From any empty folder `$S`:

```bash
mkdir -p $S/supabase && cp -R supabase/migrations $S/supabase/
sed -E -e 's/^project_id = .*/project_id = "endzone-pooler-test"/' \
  -e 's/(port = )544([0-9]{2})/\1584\2/' -e 's/(shadow_port = )544([0-9]{2})/\1584\2/' \
  supabase/config.toml > $S/supabase/config.toml
perl -0pi -e 's/\[db.pooler\]\nenabled = false/[db.pooler]\nenabled = true/' $S/supabase/config.toml
supabase start --workdir $S -x gotrue,realtime,storage-api,imgproxy,kong,mailpit,postgrest,postgres-meta,studio,edge-runtime,logflare,vector
```

The pooler answers on `postgresql://postgres.pooler-dev:postgres@127.0.0.1:58429/postgres`
(transaction mode), the database directly on port 58422.

## 2. The franchise screen's reads, at once, many times

Run the reads `listFranchises`, `getFranchise` and `getFranchiseRoster` make, all at once, 30
rounds, then 30 rounds of 10 parameterless reads at once, through the game's `createDatabase` with
the options in `database.ts`:

- through the pooler with the fix: every round answers, each under 1 s (SC-001);
- through the pooler with the fix reverted: the first round never answers (the bug);
- directly on port 58422: every round answers either way (FR-003).

## 3. Clean up

```bash
supabase stop --workdir $S --no-backup
```

## Result (2026-10-21)

Recorded in tasks.md, T006.
