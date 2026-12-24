# Quickstart: Playable Demo Match With No Sign-up

Run from `.worktrees/red-143`. A new worktree needs `yarn install` and a copy of `.env` and
`.env.development.local` from the main checkout; the engine needs
`export GITHUB_PACKAGES_TOKEN=$(gh auth token)`. Never start the site's dev server (`CLAUDE.md`).
Find the running one with `lsof -iTCP -sTCP:LISTEN` and the folder it serves with
`lsof -a -p <pid> -d cwd`. Section 3 needs it to serve this worktree; if it does not, stop and tell
the owner. Test only against the local Supabase (database on port 54422, Studio on 54423).

## 1. Automated

```bash
# The quarter rule, the demo's engine step, the end of the quarter, the measured quarter (league)
yarn workspace @endzone/league run test src/services/backgroundGameSimulation src/services/demoGame

# The flag migration and the teams command (tools)
yarn workspace @endzone/tools run test src/db/demoFeatureFlagMigration.test.ts src/db/demoMatch
yarn workspace @endzone/tools run db:check-migrations

# Regenerate the two committed files when the rosters or the city-only table change
yarn db:demo-match

# Server: the four actions on PGlite (no row written), the limits, the gate, the committed files
yarn workspace @endzone/website run test game/server/demo game/server/actions/demo

# Client: the registry, the adapters, the seam files, the guard, the screen, the invite
yarn workspace @endzone/website run test game/lib/demoGame game/lib/gamePlay game/hooks/useDemoStart game/screens/demoScreen game/components/liveGameUi

# Page, layout, proxy, flag, admin, analytics
yarn workspace @endzone/website run test app/demo proxy.test.ts lib/demoAvailability.test.ts admin lib/analytics

# Before the commit (constitution II and the quality gates)
yarn workspace @endzone/league run test
yarn workspace @endzone/website run test
yarn workspace @endzone/tools run test
yarn workspace @endzone/database run test
yarn workspace @endzone/shared run test
yarn typecheck
yarn lint
yarn lint:arch
yarn prettier --check .
```

`yarn test` across all workspaces is the final gate (the pre-push hook runs it).

The engine must not reach the browser. After `yarn build:website` (its output is `.next`, apart
from the dev server's `.next/dev`), these print nothing, and the control prints a file:

```bash
grep -rl "Game has already kicked off\|The demo has no database\|sharedHomeRoster" packages/website/.next/static
grep -rl "Preparando a demo" packages/website/.next/static
```

`yarn ci:local` runs the same build from a clean copy of the pushed commit.

## 2. Revert check (constitution II)

Break each behaviour in the source, run its command from section 1, see the named test fail with the
symptom, restore it and see the test pass. Record each failing test name in `tasks.md` Evidence and
in the pull request's "How it was tested". A test that runs under a timeout starts in its own
process group; after the batch, kill any `node (vitest` whose PPID is 1.

**Quarter and engine step**

| Behaviour                                         | Break it by                                                         | Fails                                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Real games keep four quarters                     | making `regulationQuartersOf` return 1                              | `regulationQuarters.test.ts`, `overtimePeriods.test.ts`, `demoQuarterEnd.test.ts` (four-quarter game) |
| Quarter 1's clock ends the demo                   | `handleEndOfQuarter` back to `>= 4`                                 | `demoGameFacade.test.ts` (a), `demoQuarterEnd.test.ts` (a): the game is in quarter 2                  |
| A tied quarter ends tied                          | `playsAnotherOvertime` ignoring `regulationQuarters`                | `demoQuarterEnd.test.ts` (c): quarter 5                                                               |
| A touchdown on the last play: its try, no kickoff | `executeKickoffAfterScore` back to `quarter === 2 \|\| >= 4`        | `demoQuarterEnd.test.ts` (b): a kickoff follow-up after the try                                       |
| A safety on the last play completes in quarter 1  | the same line                                                       | `demoQuarterEnd.test.ts` (d)                                                                          |
| No database is touched                            | dropping `worker.sink = createSnapSink(...)` in `openDemoWorker.ts` | `demoGameFacade.test.ts` (a), (b): "The demo has no database"                                         |
| Same state and snap, same play                    | seeding every snap with 0                                           | `demoGameFacade.test.ts` (c)                                                                          |
| The browser's situation is bounded                | removing the `quarter` literal in `demoSituationSchema.ts`          | `demoSituationSchema.test.ts`, `demoActions.test.ts` (quarter 2)                                      |
| The rosters file matches `rostersOf`              | adding an unknown key to `demoRosters.json`                         | `demoRosters.test.ts`, `demoRostersSchema.test.ts`                                                    |
| Teams are city-only                               | putting `KC` in `buildDemoRosters.ts`                               | `buildDemoRosters.test.ts`, `buildDemoMatch.test.ts`                                                  |
| The `demo` flag starts off                        | `true` in the migration                                             | `demoFeatureFlagMigration.test.ts`                                                                    |

**Server steps**

| Behaviour                       | Break it by                                             | Fails                                             |
| ------------------------------- | ------------------------------------------------------- | ------------------------------------------------- |
| No row written, no query        | `startDemo` calling `getDatabase()` and inserting a row | `demoActions.test.ts` (row counts, query counter) |
| Closed flag stops every step    | removing the `demoGate()` call in `demoAction.ts`       | `demoAction.test.ts`, `demoActionsLimits.test.ts` |
| A bad input runs nothing        | removing `schema.safeParse`                             | `demoAction.test.ts`, `demoActions.test.ts`       |
| A completed game is `game_over` | `liveChange` not wrapping `demoSnap`                    | `demoActions.test.ts`                             |

**Client and screen**

| Behaviour                               | Break it by                                                         | Fails                                          |
| --------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------- |
| A demo uses the demo steps              | removing the `isDemoGame` branch in `requestSnap.ts`                | `requestSnap.test.ts`: `playSnap` was called   |
| The play-session notes are skipped      | calling `noteGameStarted` in the demo branch of `openingKickoff.ts` | `openingKickoff.test.ts`                       |
| A completed quarter 1 stays quarter 1   | removing the guard in `executePlayAsync.ts`                         | `executePlayAsync.test.ts`: quarter 2 at 15:00 |
| A real game still moves to quarter 2    | making the guard unconditional                                      | `executePlayAsync.test.ts` (second case)       |
| The screen needs no session             | `DemoScreen` calling `useAuth()`                                    | `demoScreen.test.tsx`                          |
| One start per demo                      | removing the ref guard in `useDemoStart.ts`                         | `useDemoStart.test.ts` (`StrictMode`)          |
| `readLiveGame` answers from the browser | calling the server action in `readDemoGame.ts`                      | `readDemoGame.test.ts`                         |
| The engine stays on the server          | an `@endzone/league` import in `demoGames.ts`                       | `demoServerOnly.test.ts`                       |

**Invite and sign-up**

| Behaviour                                          | Break it by                                                | Fails                                                                          |
| -------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------ |
| The final shows the invite, not the advance button | removing the `actions` branch in `gameFinalModal.tsx`      | `gameFinalModal.test.tsx`, `liveGameBroadcast.test.tsx`, `demoScreen.test.tsx` |
| Sim to End stays in a demo                         | passing `demo` like `spectator` (no `onSimulateInstantly`) | `liveGameBroadcast.test.tsx`                                                   |
| The sign-up address                                | `gamePaths.demoSignup` without `utm_source=demo`           | `demoInvite.test.tsx`                                                          |
| "Jogar de novo" starts over                        | `router.refresh()` in place of `window.location.assign`    | `demoInvite.test.tsx`                                                          |
| A new account is guided                            | `readGuidedGame.ts` answering `done` for a new account     | `demoGuidedGame.test.ts`                                                       |

**Limits and the flag**

| Behaviour                                                     | Break it by                                                | Fails                                                             |
| ------------------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------- |
| 10 starts an hour                                             | `takeStart` without the check                              | `demoLimits.test.ts`, `demoActionsLimits.test.ts` (the 11th runs) |
| The snap budget                                               | `takeSnaps` charging 0                                     | `demoLimits.test.ts`, `demoActionsLimits.test.ts`                 |
| The cap per demo                                              | removing the `playCount` check in `demoSnap.ts`            | `demoActionsLimits.test.ts`                                       |
| Sim to End stops at the cap                                   | `demoFinish` without `maxPlays`                            | `demoActionsLimits.test.ts`                                       |
| Admin passes while closed                                     | `demoGate` ignoring `verifyAdmin`                          | `demoGate.test.ts`, `demoActionsLimits.test.ts`                   |
| Flag off is not-found                                         | removing the gate in `app/demo/page.tsx`                   | `page.test.tsx`                                                   |
| Switching `demo` forgets its cache                            | removing `forgetDemoAvailability()` in `setFeatureFlag.ts` | `setFeatureFlag.test.ts`                                          |
| The flag has its label                                        | removing the `demo` entry                                  | `flagLabels.test.ts`                                              |
| `/demo` ignores the game flag, and a closed one is a true 404 | removing the `isDemoPath` branches in `proxy.ts`           | `proxy.test.ts`                                                   |

**Events and charts**

| Behaviour                           | Break it by                                          | Fails                                                           |
| ----------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------- |
| The live screen's events are silent | removing `isSilencedByDemo` from `trackEvent.ts`     | `demoMode.test.ts`, `trackEvent.test.ts`, `demoScreen.test.tsx` |
| Real games' events are not silenced | making demo mode global                              | `trackEvent.test.ts` (outside demo mode)                        |
| `demo_finished` once, with `how`    | dropping `how` or the once-flag                      | `demoEvents.test.ts`, `demoInvite.test.tsx`                     |
| `demo_signup_clicked` instantly     | removing `sendInstantly`                             | `demoEvents.test.ts`                                            |
| The charts                          | removing `demo_to_account`                           | `retentionFunnelDashboard.test.ts`                              |
| Every event is charted              | removing the funnel's `demo_finished` step and chart | `catalogCoverage.test.ts`                                       |

## 3. Manual, in the Orca browser (the owner watches)

Needs the local stack (`yarn db:start`, then `yarn db:reset` so the migration's `demo` row exists)
and the dev server serving this worktree. `yarn db:reset` turns both flags off; switch them on:

```bash
psql "$DATABASE_URL" -c "update feature_flags set enabled = true where key in ('game', 'demo')"
```

The site keeps a flag's answer for 15 seconds. Take screenshots at 1440 px and at 390 and 360 px, in
light and dark, and put them beside the artboards (tasks T073).

1. **Closed**: `update feature_flags set enabled = false where key = 'demo'`; open
   `localhost:3000/demo` signed out: the not-found page. Sign in with the local account (an admin):
   the demo opens. Switch `demo` on again.
2. **Open, no account**: signed out, open `localhost:3000/demo`: "Preparando a demo...", then the
   live game of Kansas City (KCY) at home against Philadelphia (PHL), with the banner "Demo · 1
   quarto contra a IA" and the note that nothing is saved. No login, no franchise screen, no team
   logo, the made-up stadium name in the details.
3. **Coin toss and kickoff**: the toss, then the kickoff; the first play shows.
4. **Plays and controls**: the plays run; pause, speed and "coach decides" work; replays work. The
   console shows no `live_*` events being captured (PostHog's debug, if a key is set).
5. **4th down**: on Kansas City's 4th down the game stops with the choices (at 360 px, fully on
   screen, no sideways scroll); pick each of go for it, punt and field goal over a few demos.
6. **Sim to End**: from the middle of a quarter, tap Sim to End: the rest of the quarter plays in one
   request and the final shows.
7. **A whole quarter**: let one quarter play to the end at the default speed and time it: about 1 to 2
   minutes (SC-005). The clock stops at 0:00 in Q1; there is no second quarter; a touchdown on the
   last play shows its try and no kickoff.
8. **The end**: the final shows the score, the stats, the invite "Criar conta para continuar" and
   "Jogar de novo"; no "Continue to Next Week". "Jogar de novo" starts a new demo.
9. **Sign-up**: tap "Criar conta para continuar": `/play/signup?utm_source=demo` opens. Sign up with a
   fresh local account, confirm it, open its first live game: the guided trail shows (RED-129).
10. **Nothing saved**: before a demo and after its end,
    `psql "$DATABASE_URL" -c "select (select count(*) from games) g, (select count(*) from plays) p, (select count(*) from live_games) l, (select count(*) from careers) c"`
    prints the same numbers. A reload in the middle of a demo starts a new one.
11. **Flag off in the middle**: with a demo running, switch `demo` off in `/admin/flags`; within 15
    seconds the next play pauses the game with the banner and "A demo está fechada no momento".
12. **Phone and themes**: repeat steps 2, 5 and 8 at 390 and 360 px and in the other theme; every
    control is reachable and the invite is fully on screen.

Record pass or fail with the screenshots in `tasks.md` Evidence. A difference from an artboard is
listed as intentional (with its source) or as a gap, and gaps are fixed before the hand-over.

## 4. After the merge

- `/finish-issue RED-143` runs `/sync-dashboards`: the funnel "Da demo à conta criada" and the trend
  "Como a demo termina" must answer in Redzone's PostHog (SC-006).
- The owner switches `demo` on in `/admin/flags` only with `game` on (a person who signs up from the
  demo reaches the game only then).
- The links to post end in `?utm_source=itch`, `?utm_source=hn` or `?utm_source=ph`, so the funnel's
  breakdown by `$session_entry_utm_source` names them. The sign-up button's `utm_source=demo` only
  tells the sign-up page where the person came from.
- When the real rosters change, run `yarn db:demo-match` and commit the two files.
- The spec's `Home highlight` proposal (Portuguese, 40 and 140 characters) is the owner's to put in
  the spec header if the demo gets a headline on the site's home; the home link itself is a follow-up.
