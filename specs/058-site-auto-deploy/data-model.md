# Data Model: The Site Goes Live by Itself After a Green Merge

No database change. These are the things the pipeline reads and produces.

## Publish run

One attempt to publish a commit. Lives in a GitHub Actions run (the "Publish site" job) or in a
maintainer's terminal (`yarn deploy:website`).

| Field        | Source                                               | Notes                                        |
| ------------ | ---------------------------------------------------- | -------------------------------------------- |
| commit       | `GITHUB_SHA` (CI) or `origin/main` (terminal)        | full SHA; printed as 7 characters            |
| trigger      | `push`, `workflow_dispatch` or terminal              | pull requests never create one               |
| checks       | the commit's latest check runs, minus "Publish site" | `Supabase Preview` required                  |
| deployment   | the address `vercel deploy` prints                   | `https://<project>-<hash>-<team>.vercel.app` |
| live answers | four `address → status` pairs from the live check    | CI only; the terminal can run it by hand     |
| outcome      | published, skipped (not the newest), refused, failed | see transitions                              |

### Transitions

```text
started
  ├─ CI and commit ≠ main's head            → skipped (exit 0, notice)
  ├─ a check failed, or Supabase's missing  → refused (exit 1, names the check)
  ├─ a check pending
  │    ├─ terminal                          → refused (exit 1)
  │    └─ CI: wait ≤ 10 min, then re-read   → continues, or refused on timeout
  ├─ a credential missing (CI)              → refused (exit 1, names the variable)
  ├─ --dry-run                              → dry run (exit 0, lists the copy and the command)
  ├─ upload or remote build fails           → failed (exit ≠ 0); the site keeps its deployment
  └─ uploaded                               → published → live check
                                                 ├─ four answers match → passed
                                                 └─ any wrong answer   → failed (exit 1)
```

## Deploy credential

| Item                | Kind       | Who creates it                      | Where it lives                               |
| ------------------- | ---------- | ----------------------------------- | -------------------------------------------- |
| `VERCEL_TOKEN`      | secret     | the Vercel account owner (the user) | GitHub → repository secrets; Vercel → Tokens |
| `VERCEL_ORG_ID`     | identifier | read from the local project link    | `ci.yml`, plain                              |
| `VERCEL_PROJECT_ID` | identifier | read from the local project link    | `ci.yml`, plain                              |

The token is scoped to the team that holds the site's project and has an expiration. When it
expires, the publish fails with a message naming it, and the user replaces the secret.
