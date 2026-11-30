# Quickstart: Sign-up Source Links for Prospects Off X

Run from `.worktrees/red-127`. A new worktree needs `yarn install` and a copy of `.env` and
`.env.development.local` from the main checkout. Never start the site's dev server (`CLAUDE.md`):
find the running one with `lsof -iTCP -sTCP:LISTEN` and the folder it serves with
`lsof -a -p <pid> -d cwd`. Section 3 needs it to serve this worktree; if it does not, stop and tell
the owner. Test only against the local Supabase. `W` is `packages/website`.

## 1. Automated

```bash
# Pure rules: the ref and the link (game project, jsdom)
yarn workspace @endzone/website run test admin/lib/prospects/prospectRef.test.ts admin/lib/prospects/prospectLink.test.ts

# The action, the database change and the panel's read (server project, PGlite)
yarn workspace @endzone/website run test admin/server/prospects/assignProspectRef.test.ts admin/server/actions/queueActions.test.ts admin/server/prospects/pipeline.test.ts

# The screens and the copy button (game project)
yarn workspace @endzone/website run test admin/components/copyLinkButton admin/screens/queueScreen admin/screens/partnersScreen admin/screens/signupSourcesScreen

# The campaign code the link must agree with, and the analytics catalog (must stay green, unchanged)
yarn workspace @endzone/website run test lib/campaign lib/analytics

# Before the commit (constitution II and the quality gates)
yarn workspace @endzone/website run test
yarn typecheck
yarn lint
yarn prettier --check .
```

`yarn test` across all workspaces is the final gate (the pre-push hook runs it). No migration is
generated, so `yarn db:reset` is not needed for the tests; it is for a clean start in section 3.

## 2. Revert check (constitution II)

For each row: remove the behaviour, run the named test, see it fail with the symptom, put the
behaviour back, see it pass. Record the failing line in the PR's "How it was tested".

| Behaviour removed                                                     | Test that must fail                                                                                              | Original symptom                                          |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `_` not turned into `-`                                               | `prospectRef.test.ts` "turns an underscore into a hyphen"                                                        | `ref` fails the `refSchema` regex                         |
| no cut to 40 characters, or a trailing `-` kept                       | `prospectRef.test.ts` "cuts to 40 characters and drops a trailing hyphen"                                        | 41-character or `...-` ref                                |
| no padding with the channel                                           | `prospectRef.test.ts` "pads a one-letter handle with the channel"                                                | 1-character ref                                           |
| no `-2`, `-3` on a collision                                          | `prospectRef.test.ts` "adds a number when the ref is taken", "keeps 40 characters when the suffix is added"      | duplicate ref                                             |
| `utm_source` missing from the link                                    | `prospectLink.test.ts` "carries the ref as utm_source"                                                           | link has no `utm_source`                                  |
| `ref`, `utm_medium` or `utm_campaign` missing from the link           | `prospectLink.test.ts` "builds the link in the agreed order", "reads back through readCampaign and signupOrigin" | `source` or `utmMedium` not read back                     |
| action stores a `ref` for a status other than `approved`              | `assignProspectRef.test.ts` "refuses a prospect that is not approved"                                            | `ref` stored on a `new` prospect                          |
| action stores a `ref` for an X prospect                               | `assignProspectRef.test.ts` "refuses a prospect on X"                                                            | X prospect given a generated `ref`                        |
| update without `where ref is null`                                    | `assignProspectRef.test.ts` "keeps the ref when asked again", "gives two requests at once the same ref"          | `ref` changed on the second call                          |
| `taken` ignores sign-up sources and reserved sources                  | `assignProspectRef.test.ts` "does not reuse a source the sign-ups already carry"                                 | prospect `instagram` inherits the profile link's sign-ups |
| no retry on the unique violation                                      | `assignProspectRef.test.ts` "tries again when another prospect took the ref first"                               | action answers `failed`                                   |
| `createProspectLink` not behind `adminAction`                         | `queueActions.test.ts` "answer not found to a player / a visitor and change nothing"                             | a player's call stores a `ref`                            |
| panel drops a prospect with no sign-up                                | `pipeline.test.ts` "lists a prospect whose link has no sign-up yet, with 0"                                      | the prospect is missing                                   |
| panel lists an erased prospect, or loses its old sign-ups             | `pipeline.test.ts` "does not list an erased prospect and keeps its old sign-ups under their source"              | name or row of an erased prospect shown                   |
| screen shows `@handle` for an off-X prospect                          | `signupSourcesScreen.test.tsx` "shows the name and the channel for a prospect off X"                             | `@reddit-r-football-gm` in the cell                       |
| screen loses `@handle` for an X prospect, or the dash for no prospect | `signupSourcesScreen.test.tsx` "keeps @handle for an X prospect", "shows a dash when the source has no prospect" | cell text changes                                         |
| queue card shows no link block for an approved prospect off X         | `queueScreen.test.tsx` "offers to make the link of an approved prospect with none"                               | no "Gerar link" button                                    |
| block shows "Gerar link" for a `new` prospect                         | `queueScreen.test.tsx` "offers no link before the prospect is approved"                                          | button shown                                              |
| block hides the stored link                                           | `queueScreen.test.tsx` "shows the stored link and no Gerar link button"                                          | button shown instead of the link                          |
| copy button does not write the link                                   | `copyLinkButton.test.tsx` "copies the link"                                                                      | `writeText` not called with the link                      |
| clipboard refusal swallowed                                           | `copyLinkButton.test.tsx` "says so and keeps the text visible when the clipboard refuses"                        | no message, no text                                       |
| pipeline row has no copy button, or shows one without a `ref`         | `partnersScreen.test.tsx` "copies the link of a prospect with a ref", "offers no link without a ref"             | button missing, or shown                                  |

## 3. Manual, in the Orca browser (local stack)

Needs the local Supabase (`yarn db:start`, `yarn db:reset`) with the local admin account
(`yarn db:reset` makes `LOCAL_ACCOUNT_EMAIL` an admin), and the dev server serving this worktree.
Open the site at the address found above (`http://localhost:<port>`).

1. Sign in at `/play/login` with the local admin, then open `/admin/partners/import`.
2. Paste this round and import it:

   ```json
   {
     "round": "2026-11-30",
     "prospects": [
       {
         "channel": "reddit",
         "name": "r/Football GM",
         "kind": "community",
         "url": "https://www.reddit.com/r/Football_GM/",
         "language": "en",
         "why": "Fãs de GM de futebol americano",
         "score": 4,
         "dm": "Oi! Conhece o Redzone Boss?"
       },
       {
         "channel": "discord",
         "name": "a",
         "kind": "community",
         "url": "https://discord.com/servers/a",
         "score": 3
       }
     ]
   }
   ```

3. **US1.** Open `/admin/partners/queue`. Both cards show no link block (status `Novo`). Press
   "Aprovar" on `r/Football GM`. The card now has "Gerar link". Press it: the card shows
   `.../?ref=reddit-r-football-gm&utm_source=reddit-r-football-gm&utm_medium=reddit&utm_campaign=prospeccao`
   and "Copiar link". Press "Copiar link": "Link copiado." shows. Reload: the same link shows, with
   no "Gerar link". Approve the `a` card and press "Gerar link": its `ref` is `discord-a`.
4. **US2.** Open `/admin/partners/links`. Both prospects are listed with 0 and "—", named as
   `r/Football GM · Reddit` and `a · Discord`, not as `@...`.
5. In a private window (or after clearing the tab's storage), open the copied link with the local
   address in place of `redzoneboss.com`, and send the waiting-list form on the home with a test
   e-mail. Back in `/admin/partners/links`: `reddit-r-football-gm` shows 1 and today's date.
6. **US3.** In the queue press "Marcar como contatado" on `r/Football GM`; the card leaves the queue.
   In `/admin/partners` the row's "Link" cell shows `reddit-r-football-gm`, "1 cadastro" and
   "Copiar link". Press it. A row with no `ref` shows "—" and no button.
7. Press "Apagar dados" on the `a` card (after approving it again if needed) and confirm: it is no
   longer listed in `Cadastros por link`.
8. Check that nothing else changed: the home's form and `/privacy` look as before.

Record pass or fail for each step and a screenshot of steps 3, 4 and 6 in the PR.

## 4. Check in PostHog (the owner or the Marketing, real project)

Not possible from a developer machine. After the first generated link is used in production:

1. In PostHog, Activity (live events), filter `$pageview` with `utm_campaign = prospeccao`.
2. Confirm the event has `utm_source` equal to the prospect's `ref`, `utm_medium` equal to its
   channel and `$session_entry_utm_source` equal to the `ref`.
3. Tell the owner if a property is missing, so `docs/marketing/SIGNUP_ATTRIBUTION.md` is corrected.

## 5. After the merge

No migration and no analytics change: `/sync-dashboards` is not needed. The PR text lists the two
PENDING OWNER APPROVAL points of the spec's Open Questions.
