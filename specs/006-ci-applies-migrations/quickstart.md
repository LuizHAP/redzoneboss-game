# Quickstart: Validating Migrations Applied on Main

Each step proves one requirement. Steps 1, 2 and 7 need the user, who has access to the Supabase
account; the agent never reaches the real project.

## 1. Before anything reaches the real project (user, read-only)

In the real project's SQL Editor, run:

```sql
show server_version;
select count(*) from public.users;
select count(*) from public.newsletter_signups;
select count(*) from public.newsletter_signups_analytics;
```

**Expected**: the version starts with `17`, the same major version as the local stack and the
tests. Note the three counts for step 7. If the version is not 17, stop and replan.

## 2. Connect Supabase's GitHub integration (user)

Do it after step 1: from now on, every push to main deploys, and RED-5's three migrations are the
first ones pending.

1. In the real project, Project Settings → Integrations → GitHub → Authorize GitHub, and allow the
   Supabase app on `endzone-manager/endzone-simulator`.
2. Working directory `.` (the repository root holds `supabase/`).
3. Production branch `main`, "Deploy to production" on.
4. Automatic branching off (preview branches need the Pro plan).
5. Enable the integration. Turn on branch notifications by email if you want failures mailed.

**Expected**: the integration page shows the repository and "Deploy to production" on. If Supabase
deploys main right away, step 7 happens now.

## 3. Local gates

```bash
yarn workspace @endzone/backend run test src/db/migrationChanges
yarn test && yarn typecheck && yarn lint && yarn prettier --check .
actionlint .github/workflows/ci.yml
```

**Expected**: all pass; the change-check tests were seen failing before their code existed.

## 4. The pull request for this feature

Open the pull request.

**Expected**:

- `Migrations` passes:
  - the schema check finds nothing;
  - the rules check prints `Migration rules: OK (0 new migration(s)).`;
  - the from-zero step applies the three RED-5 migrations and ends with
    `Finished supabase db push.`.
- The pull request waits no longer for CI than before (SC-007): compare with PR #5's run.

## 5. Each check fails when it should (throwaway branch, never merged)

From a branch off this feature's branch, push one commit per case and open a draft pull request.
Revert each case before the next.

| Case                                                          | Expected failure                     |
| ------------------------------------------------------------- | ------------------------------------ |
| add a column to a schema file, no migration                   | schema check, lists the missing file |
| add a migration that selects from a table that does not exist | from-zero step, names the file       |
| add `20260101000000_old.sql`                                  | rules check, out of order            |
| edit one line of `20261007125153_league_rules.sql`            | rules check, changed on main         |
| add a migration with `CREATE INDEX CONCURRENTLY`              | rules check, not transactional       |

Close the draft pull request and delete the branch afterwards.

## 6. No credential in GitHub

```bash
grep -n -i 'secret' .github/workflows/ci.yml
gh secret list
```

**Expected**: no match in the workflow, and no `SUPABASE_*` secret (SC-004).

## 7. The first deployment (user watches)

Merge the pull request once steps 1 to 6 pass, unless step 2 already deployed.

**Expected**:

- The deployment's log in the Supabase dashboard applies the three RED-5 migrations (SC-001: within
  20 minutes of the push). Note where the dashboard shows it, so `docs/DATABASE_MIGRATIONS.md` can
  name the exact place.
- In the real project, the same queries as step 1 return the same counts, and Table Editor shows
  the game tables (SC-005).
- Database → Migrations in the dashboard lists the three versions.

## 8. A push without migrations changes nothing

The next merge without a migration.

**Expected**: the deployment applies nothing, and Database → Migrations still lists the same
versions (SC-006).
