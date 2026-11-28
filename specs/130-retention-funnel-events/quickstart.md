# Quickstart: Retention Funnel: Usage Events and First-Visit Origin on the Account

Run from `.worktrees/red-130`. A new worktree needs `yarn install` and a copy of `.env` and
`.env.development.local` from the main checkout. Never start the site's dev server (`CLAUDE.md`).
Find the running one with `lsof -iTCP -sTCP:LISTEN` and the folder it serves with
`lsof -a -p <pid> -d cwd`. Section 3 needs it to serve this worktree; if it does not, stop and tell
the owner. Test only against the local Supabase.

## 1. Automated

```bash
# Schema and migration (the migration is generated, then applied locally)
yarn workspace @endzone/tools run db:generate --name account_signup_origin
yarn db:reset

# The facade's first-play flag
yarn workspace @endzone/league run test src/services/backgroundGameSimulation/firstOfGame.test.ts

# play_called and account_created on PGlite (server project)
yarn workspace @endzone/website run test game/server/actions/games/playCalled.test.ts game/server/session/verifyPlayer.test.ts game/server/session/accountOriginSignup.test.ts game/server/accountOrigin

# session_ended, the counters and the tracker (game project, jsdom)
yarn workspace @endzone/website run test game/lib/analytics/playSession game/components/gameShell game/lib/gamePlay/requestSnap.test.ts game/lib/gamePlay/finishLiveGame.test.ts game/lib/gamePlay/openingKickoff.test.ts

# Origin reading, cookie, capture (site project)
yarn workspace @endzone/website run test lib/campaign components/accountOriginCapture components/campaignCapture

# Catalog, trackEvent, builders and dashboards
yarn workspace @endzone/website run test lib/analytics

# Before the commit (constitution II and the quality gates)
yarn workspace @endzone/league run test
yarn workspace @endzone/website run test
yarn workspace @endzone/database run test
yarn typecheck
yarn lint
yarn prettier --check .
```

`yarn test` across all workspaces is the final gate (the pre-push hook runs it).

## 2. Revert check (constitution II)

Break each behaviour in the source, run its command from section 1, see the named test fail with
the symptom, restore it and see the test pass. Record each failing test name in the pull request.

| Behaviour removed                                                         | Test that must fail                                                                                                             |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `playSnap` sends nothing                                                  | `playCalled.test.ts`: one event per snap, exact properties                                                                      |
| `firstOfGame` is always `false` (or `playCount === 0`)                    | `firstOfGame.test.ts`; `playCalled.test.ts`: exactly one `first_of_game: true`                                                  |
| the `!played.replayed` guard is dropped                                   | `playCalled.test.ts`: a retried snap sends no second event                                                                      |
| `firstOfGame` is computed from the process instead of the saved situation | `playCalled.test.ts`: after a fresh facade (reload), the next snap is not first                                                 |
| `session_ended` sent on every trigger (drop the clear-before-send)        | `playSessionStore.test.ts`: leave after idle sends nothing; leave and idle together send one                                    |
| idle end uses `now` instead of `lastActivityAt`                           | `playSessionStore.test.ts`: idle duration up to the last activity                                                               |
| `requestSnap` stops noting activity                                       | `requestSnap.test.ts`: a visible tab's snap keeps the session alive; `playSessionTracker.test.tsx`: no end after 30 min of play |
| the send-at-once option is dropped from the leave                         | `playSessionTracker.test.tsx`: `pagehide` sends with `{ sendInstantly: true }`; `trackEvent.test.ts`                            |
| `lastScreenOf` returns the raw segment                                    | `lastScreenOf.test.ts`: `/play/players/123` is `players`; `/play/x@y.com` is `other`                                            |
| a kickoff or a finish is not counted                                      | `openingKickoff.test.ts`, `requestSnap.test.ts`, `finishLiveGame.test.ts`                                                       |
| the switch is ignored by the server reader                                | `accountOriginSignup.test.ts`: switch off stores nulls and sends four nulls, and the cookie is never read                       |
| the switch is ignored by the capture                                      | `accountOriginCapture.test.tsx`: switch off writes no cookie                                                                    |
| GPC is ignored (browser or server)                                        | `accountOriginCapture.test.tsx` GPC case; `readRequestAccountOrigin.test.ts` `Sec-GPC: 1` case                                  |
| the first visit can be replaced                                           | `accountOriginCapture.test.tsx`: X then Instagram keeps X                                                                       |
| `ref` does not win over `utm_source`                                      | `readAccountOrigin.test.ts`                                                                                                     |
| `@` values kept, full referrer kept, own domain kept                      | `readAccountOrigin.test.ts`, `externalReferrerDomain.test.ts`                                                                   |
| `countNewAccount` writes the origin on every call (drop the null guard)   | `accountOriginSignup.test.ts`: a second request with another cookie leaves the first origin                                     |
| `account_created` loses the four keys                                     | `verifyPlayer.test.ts` and `accountOriginSignup.test.ts` (exact properties)                                                     |
| the `forget` render does not clear the cookie                             | `accountOriginCapture.test.tsx`: `forget` deletes the cookie                                                                    |
| a funnel step's filter or the breakdown is dropped                        | `retentionFunnelDashboard.test.ts`; `chartQueries.test.ts`                                                                      |
| a builder change alters an existing chart                                 | `existingDashboards.test.ts` (snapshot recorded before the builder edits)                                                       |
| a tutorial event loses its `offDashboard` reason                          | `catalogCoverage.test.ts`                                                                                                       |

## 3. Manual, in the Orca browser (the owner watches)

Use literal addresses (the site's port is 3000 unless `lsof` says otherwise) and the local
account. Open PostHog's debug output in the browser console (`posthog.debug()` runs in
development).

1. **play_called.** Open `http://localhost:3000/play/dashboard`, start this week's live game, kick
   off and let three snaps run. In the server log (or the browser console's PostHog debug for the
   `$identify`), check three `play_called`: the first with `first_of_game: true`. Reload
   `http://localhost:3000/play/game/<gameId>` and let one more snap run: `first_of_game: false`.
2. **session_ended on leave.** On `http://localhost:3000/play/roster`, click once, then close the
   tab. PostHog's live events (local project, or the debug log with "Preserve log") show one
   `session_ended` with `last_screen: 'roster'`, sent at once (Network: an `/e/` or `/i/v0/e/`
   fetch request with keepalive).
3. **session_ended on leaving `/play` for the site.** From the game header, sign out (lands on
   `http://localhost:3000/`): one `session_ended`.
4. **Origin off (as shipped).** In a new private window, open
   `http://localhost:3000/?utm_source=x&utm_medium=social&utm_campaign=perfil`. DevTools,
   Application, Cookies: no `rzb_origin`. The waiting list's `sessionStorage` key `rzb-campaign`
   is still written, as before.
5. **Origin on (local only, not committed).** Set `ACCOUNT_ORIGIN_ENABLED = true` locally, repeat
   step 4: `rzb_origin` holds `x`, `social`, `perfil`. Open
   `http://localhost:3000/?utm_source=instagram`: the cookie still holds `x`. Create an account at
   `http://localhost:3000/play/signup`. The local stack has email confirmation off
   (`supabase/config.toml`), so the session starts at once; the other-tab path is covered by
   `accountOriginSignup.test.ts`. In Supabase Studio (`http://localhost:54423`), table `users`: the
   new row has `signup_utm_source = 'x'`, `signup_utm_medium = 'social'`,
   `signup_utm_campaign = 'perfil'`. Reload `http://localhost:3000/play/dashboard`: the cookie is
   gone. Then open a new private window, turn on "Send a Do Not Track / Global Privacy Control"
   signal where the browser offers it (or skip this when Orca's browser has no GPC setting and
   record that), and repeat step 4: no cookie. Set the switch back to `false` before any commit,
   then check with `git diff packages/website/lib/campaign/accountOriginSwitch.ts`, which must show
   nothing.

## 4. After the merge

`/finish-issue RED-130` runs `/sync-dashboards`. In Redzone's PostHog, open
"Redzone · Funil de retenção" and check that:

- each of the five charts answers with data or an empty state, never an error;
- the funnel shows the five steps in order and a breakdown selector by `$session_entry_utm_source`;
- the return chart kept the `personsOnEventsMode` modifier (insight, "Edit as SQL/JSON"). If
  PostHog dropped it, record it, since the chart then shows more "none" (`research.md` R4).
