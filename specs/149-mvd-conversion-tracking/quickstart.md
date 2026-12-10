# Quickstart: Tell mamãe virei dev About Sign-Ups That Came From the Redzone Boss Listing

Run from `.worktrees/red-149`. A new worktree needs `yarn install` and a copy of `.env` and
`.env.development.local` from the main checkout. Never start the site's dev server (`CLAUDE.md`).
Find the running one with `lsof -iTCP -sTCP:LISTEN` and the folder it serves with
`lsof -a -p <pid> -d cwd`. Section 3 needs it to serve this worktree; if it does not, stop and tell
the owner. Test only against the local Supabase, with a fake key and a fake id (never the real
key: a local run would report a real conversion to Hermes).

## 1. Automated

```bash
# Browser and shared pieces (site project)
yarn workspace @endzone/website run test lib/mvd components/mvdIdCapture app/layout.test.tsx components/privacyPolicy lib/analytics

# The conversion component, the shell and the entry page (game project, jsdom)
yarn workspace @endzone/website run test game/components/mvdConversion game/components/playerGameShell app/play/page.test.tsx

# The window, the due check, the carried id and verifyPlayer (server project, PGlite)
yarn workspace @endzone/website run test game/server/mvd game/server/session/verifyPlayer.test.ts

# Before the commit (constitution II and the quality gates), with NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN unset
yarn workspace @endzone/website run test
yarn typecheck
yarn lint
yarn prettier --check .
```

`yarn test` across all workspaces is the final gate (the pre-push hook runs it). After the PR is
pushed, `yarn ci:local` on its head posts the `local-ci` status.

## 2. Revert check (constitution II)

Break each behaviour in the source, run its command from section 1, see the named test fail with the
symptom, restore it and see the test pass. Record each failing test name in the pull request. If a
script drives this, start each run in its own process group and kill the group on timeout; afterwards
run `ps -axo pid,ppid,etime,command | grep "node (vitest"` and kill any vitest whose PPID is 1.

| Behaviour removed                                                                    | Test that must fail                                                                                |
| ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `mvdKey()` ignores an empty value                                                    | `mvdConfig.test.ts`: unset and empty answer `null`                                                 |
| `isMvdCid` accepts 15 or 17 characters, symbols or lower-case non-ASCII              | `isMvdCid.test.ts`                                                                                 |
| `readMvdCidFromSearch` reads the first of two `mvd_cid`                              | `readMvdCidFromSearch.test.ts`: twice answers `null`                                               |
| `hasKeptMvdId` reads only the cookie (or only `localStorage`)                        | `keptMvdId.test.ts`: either place alone is kept                                                    |
| `forgetKeptMvdId` leaves one of the two places                                       | `keptMvdId.test.ts`: both gone                                                                     |
| `loadMvdScript` skips a conversion tag when the plain tag is already in the page     | `loadMvdScript.test.ts`: conversion tag added beside the plain one (FR-006)                        |
| `loadMvdScript` adds the conversion without `data-evento`, or adds `data-valor`      | `loadMvdScript.test.ts`: attributes of both tags                                                   |
| `loadMvdScript` adds a second identical tag                                          | `loadMvdScript.test.ts`: the same call twice adds one                                              |
| `loadMvdScript` runs `onLoad` on `error`                                             | `loadMvdScript.test.ts`: `error` runs nothing                                                      |
| `MvdIdCapture` loads the tag with no id, or with an invalid one                      | `mvdIdCapture.test.tsx`: no id, `abc`, 17 characters, twice: no script                             |
| `MvdIdCapture` is not mounted in the root layout                                     | `app/layout.test.tsx`                                                                              |
| `MvdIdCapture` ignores the key                                                       | `mvdIdCapture.test.tsx`: key unset adds nothing and reads nothing                                  |
| `appendMvdCid` drops the target's own query or hash                                  | `appendMvdCid.test.ts`                                                                             |
| `/play` stops carrying the id, or carries an invalid one                             | `app/play/page.test.tsx`: each target; invalid, twice and key-unset cases add nothing              |
| `MvdConversion` loads with no kept id and none in the address                        | `mvdConversion.test.tsx`: no id, no script                                                         |
| `MvdConversion` does not remove the id after `load`, or removes it before it         | `mvdConversion.test.tsx`: id stays until `load`, gone after                                        |
| `MvdConversion` sends the event on `error`, or twice                                 | `mvdConversion.test.tsx`: one `trackEvent('mvd_conversion_sent')` after `load`, none after `error` |
| `MvdConversion` loads twice under StrictMode                                         | `mvdConversion.test.tsx`: one conversion tag                                                       |
| the shell mounts `MvdConversion` for a signed-out visitor, or when not due           | `playerGameShell.test.tsx`                                                                         |
| the window is 25 hours, or a day-old account counts                                  | `newAccountWindow.test.ts`: inside, at the edge, past it, slightly in the future                   |
| `verifyPlayer` returns `null` or an old date for the request that counts the account | `verifyPlayer.test.ts`: the counting request's `signupCountedAt` is inside the window              |
| `isMvdConversionDue` ignores the key or the window                                   | `isMvdConversionDue.test.ts`                                                                       |
| the GPC guard is dropped from the browser readers                                    | `mvdIdCapture.test.tsx`, `mvdConversion.test.tsx`: GPC adds nothing and removes a kept id          |
| `Sec-GPC` is ignored by the server helpers                                           | `mvdCidToCarry.test.ts`, `isMvdConversionDue.test.ts`, `app/play/page.test.tsx`                    |
| the policy paragraph or the date is missing                                          | `privacySectionsMvd.test.ts`                                                                       |
| the chart is missing, or `account_created` is not beside it                          | `acquisitionDashboard.test.ts`; `catalogCoverage.test.ts` (event on no chart)                      |

## 3. Manual, in the Orca browser (local stack)

Setup. This is where the owner steps happen:

1. `yarn db:start` is running and `yarn db:reset` has run; turn the game on:
   `psql "$DATABASE_URL" -c "update feature_flags set enabled = true where key = 'game'"`.
2. Put `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN=pk_test_local_000000000000` in this worktree's `.env.development.local`.
   **`NEXT_PUBLIC_*` values are inlined when the app starts or builds**: ask the owner to restart the
   dev server serving this worktree. The agent does not.
3. Open the browser's network panel and filter by `mamaevireidev`. The test id is
   `AbCd1234EfGh5678`. Between scenarios clear the site data (cookies and local storage) for
   `localhost`.

| #   | Scenario                                                                                                            | Expected                                                                                                                                                                                                                                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Open `http://localhost:3000/?mvd_cid=AbCd1234EfGh5678&utm_source=mvd`                                               | one `conv.js` request, no `api/conv`; cookie and local storage `mvd_cid` hold the id                                                                                                                                                                                                                                                                |
| 2   | Same on `/ranking`, then on `/play/login`                                                                           | the same each time                                                                                                                                                                                                                                                                                                                                  |
| 3   | Signed out, open `/play?mvd_cid=AbCd1234EfGh5678`                                                                   | lands on `/play/login?mvd_cid=AbCd1234EfGh5678`; the id is kept. `curl -sI 'http://localhost:3000/play?mvd_cid=AbCd1234EfGh5678'` shows that `Location`                                                                                                                                                                                             |
| 4   | Same with the game turned off (`update ... set enabled = false`, wait 15 s)                                         | the maintenance page (503, address kept); the id is kept                                                                                                                                                                                                                                                                                            |
| 5   | `curl -sI -H 'Sec-GPC: 1' 'http://localhost:3000/play?mvd_cid=AbCd1234EfGh5678'`                                    | `Location: /play/login` with no `mvd_cid`                                                                                                                                                                                                                                                                                                           |
| 6   | Open `/?mvd_cid=abc`, `/?mvd_cid=AbCd1234EfGh5678X`, `/`                                                            | no `conv.js` request, nothing kept                                                                                                                                                                                                                                                                                                                  |
| 7   | With the id kept (scenario 1), sign up a new email account at `/play/signup`, then reload the page and open `/play` | local confirmations are off, so the sign-up navigates inside the app to the first game page (`/play/franchise`), which sends the conversion: one `conv.js` request and one `api/conv?...evento=cadastro&via=js&k=pk_test_local_000000000000&cid=AbCd1234EfGh5678`; cookie and local storage `mvd_cid` are gone; the reload and `/play` send nothing |
| 8   | A new account with no kept id                                                                                       | no request to `mamaevireidev.com.br`                                                                                                                                                                                                                                                                                                                |
| 9   | With the id kept, sign in to an account whose `signup_counted_at` is two days old                                   | no request. Make it old with `update public.users set signup_counted_at = now() - interval '2 days' where email = '<the account>'`                                                                                                                                                                                                                  |
| 10  | With the id kept, block `mamaevireidev.com.br` in the network panel and repeat scenario 7                           | the game looks the same, no error on screen, the id is still kept, and no `mvd_conversion_sent` reaches PostHog                                                                                                                                                                                                                                     |
| 11  | A provider sign-up (Google, Apple, Discord)                                                                         | the same as scenario 7 from the callback's landing page, with no reload needed. Needs the provider's local credentials; if they are missing, record "not run" and why                                                                                                                                                                               |
| 12  | Remove the key and restart (owner), open scenario 1's address                                                       | no request, nothing kept, nothing removed                                                                                                                                                                                                                                                                                                           |

Global Privacy Control cannot be set in this browser; the unit tests and scenario 5 cover it, and
the pull request says so.

Record pass or fail with the network panel's evidence for each scenario in the pull request, and a
screenshot of the privacy page's new text (`/privacy`) for the owner's wording approval.

## 4. Owner steps (not code)

- Approve the wording in `contracts/privacyPolicy.md` as it stands in the PR.
- Set `NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN=pk_sSK4bDsXuwujcqM4khXZKdDX` in the Vercel project (Production), **then
  publish again** (`yarn ship <PR>` after the merge, or `yarn deploy:website`): the value is baked
  into the build, so changing the variable alone does nothing.
- After the first real click on "Visitar" and a sign-up in the same browser, check the funnel and the
  campaign link in the Hermes panel (SC-005) and the new chart on `Redzone · Aquisição`.
- `/finish-issue` runs `/sync-dashboards` because the chart changed.
