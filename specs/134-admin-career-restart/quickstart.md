# Quickstart: Admin Restarts Their Career From Zero

Run from `.worktrees/red-134` (dependencies are installed). Never start the site's dev server
(`CLAUDE.md`): it is already running. Find its port with `lsof -iTCP -sTCP:LISTEN` and the folder it
serves with `lsof -a -p <pid> -d cwd`; for section 3 it must serve this worktree, otherwise stop and
tell the owner. Test only against the local Supabase, never the real project.

## 1. Automated

```bash
# The delete and the restart with a team: real rows, every table counted
yarn workspace @endzone/league run test src/services/career

# The three actions, the franchise page and the production refusals of the shared-league tools
yarn workspace @endzone/website run test game/server/actions/me game/server/actions/season app/play/franchise

# The panel, the dialog, the franchise screen, the provider and the Central
yarn workspace @endzone/website run test game/components/hq/hqPage game/screens/franchiseScreen game/screens/dashboardScreen game/lib game/components/gameShell

# Measurement: the catalog and the dashboards
yarn workspace @endzone/website run test lib/analytics

# Before the commit (constitution II and the quality gates)
yarn workspace @endzone/league run test
yarn workspace @endzone/website run test
yarn typecheck
yarn lint
yarn prettier --check .
```

`yarn test` (every workspace) is the final gate before the pull request. One index-only migration is added (R11), so
`yarn db:reset` applies it to the local database.

## 2. Revert check (constitution II)

Each row: remove or break the behaviour in the source, run the command, see the named test fail,
restore, see it pass. Record the failing names in the pull request.

| Behaviour removed                                                                    | Test that must fail (file: case)                                                                                                                     | Run                                                                         |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| one table is left out of the delete (comment out any one step)                       | `deleteCareers.test.ts`: every table of the user's careers is empty; the drift guard lists the expected tables                                       | `yarn workspace @endzone/league run test src/services/career`               |
| the delete is selected by anything but the user's own careers (drop the user filter) | `deleteCareers.test.ts`: another player's career, the shared league and the account tables are unchanged, by count and row                           | same                                                                        |
| ended careers are kept (filter to `status = 'active'`)                               | `deleteCareers.test.ts`: the earlier ended career and its points are gone                                                                            | same                                                                        |
| the delete is not one transaction (run the steps on `db`, not `tx`)                  | `deleteCareers.test.ts`: a pinned career season rolls every row back                                                                                 | same                                                                        |
| `startCareer` is skipped or runs on another team                                     | `restartCareerWithTeam.test.ts`: one active career, the same team, week 1, a roster copy, the first press question                                   | same                                                                        |
| a failing `startCareer` leaves the delete committed                                  | `restartCareerWithTeam.test.ts`: an unknown team id keeps the old career whole                                                                       | same                                                                        |
| the admin check is dropped from an action                                            | `restartCareer.test.ts`, `leaveTeam.test.ts`, `resetSeason.test.ts`: a non-admin is `not_allowed` and every count equal                              | `yarn workspace @endzone/website run test game/server/actions`              |
| an action refuses in production (re-add `developmentToolsEnabled`)                   | the same files: the admin succeeds with `NODE_ENV` production                                                                                        | same                                                                        |
| the action reads an account from input instead of the session                        | `restartCareer.test.ts`: two admins, the signed-in one restarts, the other's career is whole                                                         | same                                                                        |
| `career_busy`, `not_signed_in` or "no career" is not refused                         | the three action tests: each refusal with equal counts                                                                                               | same                                                                        |
| the event is not sent, sent twice, sent on a refusal, or without `tool`              | the three action tests: `serverEventsForTest('admin_career_restarted')` once with the properties, none on refusal                                    | same                                                                        |
| `createSeason` or `generatePlayoffs` open in production                              | `developmentSeasonTools.test.ts`: both `not_allowed` in production, rows unchanged                                                                   | `game/server/actions/season`                                                |
| the panel shows to a non-admin, or hides in production                               | `hqAdminTools.test.tsx`: three buttons for an admin with `NODE_ENV` production, none for a non-admin, no "Local only"                                | `game/components/hq/hqPage`                                                 |
| the confirm button enables on a wrong or empty text                                  | `typedConfirmDialog.test.tsx`: disabled until `typed.trim()` equals the username, per tool                                                           | same                                                                        |
| Cancel or Escape runs the action; a second click runs it twice                       | `typedConfirmDialog.test.tsx`: no call on Cancel and Escape; one call on a double click while busy                                                   | same                                                                        |
| a failure closes the dialog                                                          | `typedConfirmDialog.test.tsx`: the message shows, the dialog stays                                                                                   | same                                                                        |
| Restart does not go to team selection with the line; the line shows to a non-admin   | `hqAdminTools.test.tsx`: `router.push('/play/franchise?restarted=true')`; `page.test.tsx` and `franchiseScreen.test.tsx`: the line for an admin only | `game/components/hq/hqPage app/play/franchise game/screens/franchiseScreen` |
| the catalog entry or its `offDashboard` reason is missing                            | `catalogCoverage.test.ts` and typecheck                                                                                                              | `lib/analytics`                                                             |

## 3. The panel, the dialog and the journey in the Orca browser

Use the account the owner signs in with locally (an admin, `yarn db:reset` makes it one). The
`game` flag must be on (`CLAUDE.md`, "The game's release flag"). Compare each step with the board
named in brackets on the canvas "Redzone Boss Admin", page "Carreira": the dark theme at 1440 px,
the light theme at 390 px (the phone board is light). Take a screenshot at each numbered step.

Boards: "Central · ferramentas de admin (RED-134)", "Recomeçar do zero · confirmação (RED-134)",
"Recomeçar do zero · celular, tema claro (RED-134)", "Recomeçar do zero · depois (RED-134)". Local
copies of the sources are in the session scratchpad, `canvas134/project/`.

Expected, approved deviations to confirm on screen: the field asks for the username (not
`RESTART`); no "Local only" or "Live site and local" tag on the cards; the hints of Change Team and
Reset Season are the new ones.

1. Open `http://localhost:3000/play/dashboard` at 1440 px with a career that has played at least one
   game. Scroll to the panel [Central · ferramentas de admin]. Check the heading "Admin tools", the
   note "Only admins see this box", three cards in a row, a red solid Restart button, an outline
   Change Team, an outline red Reset Season, each with its hint and no tag.
2. Click Restart from zero [confirmação]. Check the title, the two lists, the field label "Type your
   username to confirm", the disabled red "Delete my career". Type part of the username: still
   disabled. Type it in full with a trailing space: enabled, and the field border turns green.
   Press Escape: the dialog closes and the career is still there.
3. At 390 px, light theme [celular, tema claro]: the dialog fits without horizontal scroll, the
   buttons stack with Cancel last, every control at least 44 px high.
4. Restart for real at 1440 px. Check [depois]: the page is team selection, the green line "Your
   career was deleted. Choose a team to start again.", no old team in the header or the career bar,
   no "changing franchise" banner. Reload the page: the line stays only because of the address;
   open `/play/franchise` without the query: no line.
5. Choose a team. Check the Central is week 1 with the first press question, an empty job record,
   no trades or news from before, and the roster is the league's.
6. Play or simulate a game so the career has a result, then use Change Team: type the username,
   confirm. Check team selection with no old team and no banner of the restart. Pick a team again.
7. Use Reset Season on that career: type the username, confirm. Check the Central stays on the same
   team, at week 1, with no result, a fresh first press question, and `/play/job`, `/play/news`,
   `/play/market` and `/play/draft` show the starting state.
8. Count the rows (local database only, `psql "$DATABASE_URL"`): `select count(*) from careers where user_id = '<the admin>'`
   is 1 after step 7; `select status from careers where user_id = '<the admin>'` has no `ended`.
9. Sign in as a second local account with a career (a non-admin): the Central shows no admin panel.
   After the restarts above its career, roster and ranking points are as before.
10. Production mode cannot be reached from the running dev server, so the unit tests stand in for
    it: `hqAdminTools.test.tsx` and the three action tests run with `NODE_ENV` production and show the
    three tools present, "Start season" absent and every action answering.

## 4. Evidence for the validation packet

- the output of section 1 and the failing test names of section 2;
- the screenshots of steps 1 to 7 at 1440 and 390 px next to the boards;
- the answers of step 8;
- the list of approved deviations above and the open question of `research.md` R5.

## Risks to watch while checking

- Change Team now does what Restart does (`research.md` R5): if the owner wants an archive kept, the
  spec changes first.
- A live game open in another tab when the career is deleted shows the game's "not found" state;
  expected.
- `yarn ci:local` is the owner's gate; run it on the pushed head after the PR is opened.
