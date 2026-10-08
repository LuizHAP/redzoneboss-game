# Data Model: Migrations Applied by CI on Main

This feature adds no table. It works with files in the repository, the real project's migration
history and the settings of Supabase's GitHub integration.

## Migration file

| Field   | Source                                           | Rule                                                                          |
| ------- | ------------------------------------------------ | ----------------------------------------------------------------------------- |
| version | the 14 digits before `_` in the name             | unique; sets the order (`migrationFiles.test.ts`)                             |
| name    | the rest of the file name, before .sql           | `[a-z0-9_]+`                                                                  |
| kind    | drizzle-kit (`generate`, `--custom`) or a script | schema changes in drizzle-kit's journal (`meta/`), data-only files outside it |
| body    | SQL, split by `--> statement-breakpoint`         | no statement from R2's non-transactional list (FR-004)                        |

Lifecycle:

```text
proposed (in a pull request) ──merge──▶ on main ──deployment──▶ applied (history row)
                                          │
                                          └─ deployment fails ─▶ on main, not applied
```

- **proposed**: the pull request may add, change or delete it freely.
- **on main**: never changed or deleted again (FR-009). The only exception is a migration that
  never reached the real project because its deployment failed (spec, Edge Cases).
- **applied**: recorded in the real project's history. Undoing it takes a new migration.

## Migration history (real project)

`supabase_migrations.schema_migrations`, owned by the Supabase CLI: `version`, `name`,
`statements`. It is created on the first deployment, which adds one row per applied file inside
the same transaction as the file (research R2, R10). The real project has no such table until the first run.

## Pull request change (input of the order and edit checks)

| Field  | Values                    | Meaning                                       |
| ------ | ------------------------- | --------------------------------------------- |
| status | `A`, `M`, `D`             | added, changed or removed, renames as `D`+`A` |
| path   | `supabase/migrations/...` | only `.sql` files count; `meta/` is exempt    |

## Problem (output of the order and edit checks)

| Kind               | When                                                                  | Requirement |
| ------------------ | --------------------------------------------------------------------- | ----------- |
| `changedOnMain`    | an `M` or `D` on a `.sql` file that exists on main                    | FR-009      |
| `outOfOrder`       | an added `.sql` whose version is not greater than the newest on main  | FR-008      |
| `notTransactional` | an added `.sql` with a statement that cannot run inside a transaction | FR-004      |

Each problem carries the file name and a one-line fix; the exact wording is in
[contracts/ci-checks.md](contracts/ci-checks.md).

## Supabase GitHub integration (real project settings)

| Setting              | Value                                    |
| -------------------- | ---------------------------------------- |
| repository           | `endzone-manager/endzone-simulator`      |
| working directory    | `.`                                      |
| production branch    | `main`                                   |
| Deploy to production | on                                       |
| automatic branching  | off (preview branches need the Pro plan) |

GitHub holds no credential for the real project; the Supabase app installed on the repository is
the connection (FR-005).
