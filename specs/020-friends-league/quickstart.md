# Quickstart: Friends League

Run from `.worktrees/red-20`. The worktree needs its own `yarn install` and a copy of `.env` and
`.env.development.local`. The site's dev server is already running (never start it); the manual
checks run against the **local** Supabase only.

## 1. Automated

```bash
yarn db:reset                                      # applies the new migration from zero
yarn workspace @endzone/database run test          # RLS and checks of the three tables, the careers check
yarn workspace @endzone/shared run test            # constants and deadlineTime
yarn workspace @endzone/league run test src/services/leagues src/domains/leagues src/repositories/leagues
yarn workspace @endzone/league run test src/services/season src/services/career src/services/groups
yarn workspace @endzone/website run test game/server/actions/leagues game/server/session game/server/league
yarn workspace @endzone/website run test app/api/internal app/play/groups
yarn workspace @endzone/website run test lib/analytics lib/leagues
yarn test                                          # every workspace
yarn typecheck && yarn lint && yarn prettier --check .
yarn workspace @endzone/tools run db:check-migrations   # the migration rules, against main
```

`yarn db:generate` must write nothing after the migration is committed (CI's "Schema matches its
migrations").

## 2. Revert check (constitution II)

Every test below was seen failing before its code and is shown failing again with the behavior
removed, then passing with it back. The table is filled while building, one row per requirement,
with the command and the failing symptom.

| Requirement                                                    | Test                                                                                                        | Revert                           | Expected failure                                                |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------- |
| FR-001 create makes group, league and seat in one transaction  | `createLeague.test.ts`                                                                                      | remove the seat insert           | the owner has no club                                           |
| FR-003 one league per account                                  | `createLeague.test.ts`, `joinGroup.test.ts` (`already_in_league`)                                           | remove the check                 | a second league is created / joined                             |
| FR-004 one human per club, under concurrency                   | `takeClub.test.ts` (two at once)                                                                            | drop `league_seats_club_unique`  | both hold the club                                              |
| FR-005 "sem clube" not waited for                              | `humansWaiting.test.ts`, `closeLeagueWeek.test.ts`                                                          | count seatless members           | the week never closes                                           |
| FR-009 admin refused                                           | `takeClub.test.ts`                                                                                          | remove the check                 | an admin holds a club                                           |
| FR-010 one shared world, not copied                            | `startLeague.test.ts` (one `careers` row, one season)                                                       | build per member                 | N seasons                                                       |
| FR-011 world reachable only through a seat                     | `leagueAccess.test.ts`, `listCareers` assertion                                                             | give the world a user id         | a user's reads return the world                                 |
| FR-012 world deleted with the last human                       | `deleteLeagueWorld.test.ts`, `releaseLeagueSeat.test.ts`                                                    | skip the delete                  | rows of the world remain                                        |
| FR-014 / SC-005 solo career untouched                          | `verifyPlayer.test.ts`, `switchWorld.test.ts`                                                               | write to the solo career on join | its season, week or roster changed                              |
| FR-016 active world resolution                                 | `verifyPlayer.test.ts`, `activeWorldSql.test.ts`                                                            | resolve the solo career first    | the league member plays the solo career                         |
| FR-017 hidden tabs, guards, `soloOnly`                         | `careerTabs.test.tsx`, `requireSoloPlayer` page tests, `playerAction.test.ts`, `leagueActionPolicy.test.ts` | remove each guard                | the tab shows / the page opens / the action runs                |
| FR-018 / SC-008 no points, job or press rows from a league     | `closeLeagueWeek.test.ts` (row counts of every per-career table)                                            | do not skip `recordWeekPoints`   | `career_game_points` fails on the null user id, or a row exists |
| FR-019 ready, undo; closing clears flags                       | `setReady.test.ts`                                                                                          | store a boolean cleared by hand  | a stale flag survives a close                                   |
| FR-020 "Pronto" with the game unplayed asks, then the AI plays | `setReady.test.ts`, `readyButton.test.tsx`                                                                  | skip the confirmation            | the game is played without it                                   |
| FR-021 out of the playoffs counts ready; a bye still waits     | `humansWaiting.test.ts`                                                                                     | invert the rule                  | the league waits for an eliminated human                        |
| FR-022 same pipeline, one-human steps skipped                  | `closeLeagueWeek.test.ts` (the pipeline's own stored result)                                                | call the playoff guard           | "Your team has not played its game" in a playoff week           |
| FR-023 / SC-003 closes once                                    | `closeLeagueWeekRace.test.ts` (100 repetitions)                                                             | remove the claim                 | two closes or a skipped week                                    |
| FR-024 AI plays for the not-ready                              | `closeLeagueWeek.test.ts`                                                                                   | skip `playRemaining`             | the not-ready game stays scheduled and the close refuses        |
| FR-025 deadline rule                                           | `weekDeadline.test.ts`                                                                                      | drop the 6 hours                 | a week closes minutes after it opens                            |
| FR-026 / SC-002 route and self-healing close                   | `route.test.ts`, `closeDueLeagues.test.ts`, `healOverdueLeagueWeek.test.ts`                                 | remove the heal                  | an overdue week stays open after a member's read                |
| FR-027 playoffs, champion                                      | `closeLeagueWeek.test.ts` (a full season)                                                                   | skip the stage                   | no champion, season not complete                                |
| FR-028 no timer                                                | `deadlineCountdown.test.tsx` (no fetch)                                                                     | add a poll                       | a request on the clock                                          |
| FR-035 RLS                                                     | `leagues.test.ts`                                                                                           | remove `.enableRLS()`            | `anon` reads rows                                               |
| FR-036 same not found                                          | `leagueAccess.test.ts`                                                                                      | answer a different text          | a non-member can tell a league exists                           |
| FR-037 no email                                                | `getLeaguePage.test.ts`, `leagueTypes` scan                                                                 | add `email` to a view            | the scan fails                                                  |
| Trap 1: kickoff leaves another human's game                    | `decideWeekGames.test.ts`, `liveGameActions` league case                                                    | drop `skipTeamIds`               | the second human's game is decided by the first's kickoff       |
| Trap 2: two-human game not played live in P1                   | `teamGame.test.ts`                                                                                          | drop the refusal                 | one human plays both sides                                      |
| FR-044 events                                                  | `*.test.ts` with `serverEventsForTest`, `catalogCoverage.test.ts`                                           | remove a call                    | the event is missing                                            |
| FR-043 solo unchanged                                          | every existing test of the touched files, unchanged                                                         | n/a                              | the suite stays green                                           |

## 3. Manual, in the Orca browser (two sessions)

Prerequisites: `yarn db:start`; the game's flag on
(`psql "$DATABASE_URL" -c "update feature_flags set enabled = true where key = 'game'"`); two
**non-admin** accounts made at `/play/signup` (the local account is an admin and is refused a club):
call them A (the owner) and B. Open `http://localhost:3000/play` in two Orca browser tabs with
separate sessions, A in one and B in the other, so the two can be watched side by side. Save a
screenshot of every step marked (shot).

Where the check meets the artboards, open the canvas page "Carreira" beside the build and compare
the board named in the step; list each difference as intentional (cite the spec line) or a gap.

1. **Create (US1)**. As A, open Grupos, "Criar liga com amigos". Compare with `Liga · criar` (shot,
   1280 px and 360 px, dark and light). Type "Liga dos Cornetas", keep 21:00, pick a club, submit.
   The code and link show with "Copiar". Refresh: the league is in the list with the "Liga" badge.
   Try a name of 2 characters: the field says so. Try creating a second league: the message of
   `already_in_league`.
2. **Join and pick (US2)**. As B, open the invite link of A's league (`Liga · convite por link`: the
   landing follows RED-132's board, plan Q7), sign in, join. The picker shows A's club taken with
   "Técnico: A" (shot, compare `Liga · escolher clube`). B picks a free club. In A's tab, reload the
   lobby: B appears with the club. Open a third profile or reuse A's club id in B's request (devtools)
   to see "Este clube já tem técnico. Escolha outro."
3. **Start (US3)**. As B (not the owner) there is no "Começar liga". As A with one human the button is
   disabled with its reason; with B seated it starts (shot, `Liga · sala de espera`). Week 1 opens
   with a deadline of the next 21:00 at least 6 hours away.
4. **The Central (US4)**. As A, open the Central: the league week card, the countdown, "Pronto",
   the list with A "aguardando" and B "aguardando"; the career bar has no Job, Market, Renewals or
   Draft (shot, compare `Liga · Central da semana`, and at 360 px light the phone board). Open
   `/play/job` by address: sent to the Central. Standings and Schedule mark A's and B's clubs with
   their usernames (shot, `Liga · classificação e calendário`); both accounts read the same table.
5. **Play and ready (US3)**. A plays their game live. B presses "Pronto" with the game unplayed: the
   confirmation appears; confirm: B's game is final, B is ready. In A's tab, reload: B is "pronto".
   A presses "Pronto" after finishing: the week closes at once, week 2 opens, flags are clear, the
   recap says "Todos prontos." (shot, `Liga · semana fechada`). Both read the same standings.
6. **Undo**. In week 2, B presses "Pronto", then "Desfazer": the week waits for B again.
7. **Deadline (US3 scenario 5)**. In `psql`, `update leagues set deadline_at = now() - interval '1
minute'` for this league (local only). With the `pg_cron` job not set up locally, reload as A: the
   self-healing close runs, the AI plays B's game if B was not ready, and the recap names B. Then
   call the route by hand:
   `curl -s -X POST -H "Authorization: Bearer $LEAGUE_CRON_TOKEN" http://localhost:3000/api/internal/leagues/close-due`
   returns `{"closed":0,"pending":0}`; with a wrong token, `401`.
8. **Switch (US5)**. As A, who also has a solo career (make one first for the check): the world switch
   shows "Liga" and "Minha carreira"; choose "Minha carreira": the solo Central, week unchanged
   (shot, `Liga · mudar de mundo`); switch back. As a new account with no solo career, "Minha
   carreira" offers choosing a team. As B, leave the league: the solo career is the active world and
   B's club is run by the AI (A's list shows no human on it).
9. **Playoffs (FR-027)**. In `psql`, mark the regular season's games of the league's world completed
   with a score (the world is the `careers` row with a `league_id`), then close weeks from the
   Central or the route until the final. A human whose club is out of the playoffs counts as ready
   without pressing; a human's unplayed playoff game is played by the AI at the deadline; at the end
   the league shows its champion and "A próxima temporada ainda não está disponível nas ligas com
   amigos."
10. **Coach ranking (SC-008)**. `select count(*) from career_game_points` before and after steps 5 to
    9: the same number. `/ranking` shows no league club.
11. **Privacy (SC-006)**. With the local anon key, `curl "$SUPABASE_URL/rest/v1/leagues"`,
    `league_seats` and `league_week_closes`: `[]` or a permission error, never a row.
12. **Phone (SC-010)**. Every screen above at 360 px, light and dark: no horizontal scroll, every
    action reachable by keyboard, tap targets 44 px.

Record pass or fail with the screenshot for each step in the pull request.

## 4. On the real project, once (owner)

1. Add `LEAGUE_CRON_TOKEN` to Vercel (Production) and to Supabase Vault as `league_cron_token`, and
   `league_close_url` (`contracts/deadlineTrigger.md`); create the `pg_cron` job.
2. Run the three checks of `contracts/deadlineTrigger.md`. Until they pass, the deadline closes only
   on a member's first read or action.

## 5. After the merge

`/finish-issue RED-20` runs `/sync-dashboards` (the four charts). Within a week, read in PostHog the
leagues created, how weeks close (`league_week_close_via`) and the funnel. The privacy wording is
applied only after the owner's approval.
