# Quickstart: Ideas Board with Votes and Status, Inside the Game

Run from `.worktrees/red-141`. A new worktree needs `yarn install` and a copy of `.env` and
`.env.development.local` from the main checkout. Never start the site's dev server (`CLAUDE.md`). Find
the running one with `lsof -iTCP -sTCP:LISTEN` and the folder it serves with
`lsof -a -p <pid> -d cwd`. Section 3 needs it to serve this worktree; if it does not, stop and tell the
owner. The addresses below say `localhost:3000`; use the port the server printed. Test only against the
local Supabase (database on port 54422, `yarn db:start`).

## 1. Automated

```bash
# Database: the tables' RLS through anon and authenticated, the checks, the primary key
yarn workspace @endzone/database run test src/schema/ideas.test.ts
yarn workspace @endzone/tools run test src/db/rowLevelSecurity.test.ts src/db/migrationFiles.test.ts
yarn workspace @endzone/tools run db:check-migrations origin/main

# Shared: the text helper
yarn workspace @endzone/shared run test src/utils/ideaText.test.ts

# League: the slot rule, then every service (board, vote, undo, submit, quota, mine, response shapes)
yarn workspace @endzone/league run test src/domains/ideas src/services/ideas

# Website, server project (PGlite): the actions, the readers, the admin changes
yarn workspace @endzone/website run test game/server/actions/ideas game/server/data/ideas game/server/actions/playerAction.test.ts game/server/session admin/server

# Website, site project: copy, dates, analytics, the code scan, the privacy text
yarn workspace @endzone/website run test lib/ideas lib/analytics components/privacyPolicy

# Website, game project (jsdom, mocked trackEvent): screens, components, the menu, the pages, the admin
yarn workspace @endzone/website run test game/screens/ideasScreen game/screens/newIdeaScreen game/screens/myIdeasScreen game/components/ideas game/hooks/useIdeaVote game/components/gameShell game/navigation app/play/ideas admin app/admin

# Before the commit (constitution II and the quality gates)
yarn workspace @endzone/shared run test
yarn workspace @endzone/database run test
yarn workspace @endzone/league run test
yarn workspace @endzone/tools run test
yarn workspace @endzone/website run test
yarn typecheck
yarn lint
yarn lint:arch
yarn prettier --check .
```

`yarn test` across all workspaces is the final gate (the pre-push hook runs it). After a change to the
schema, `yarn db:generate` must write nothing.

## 2. Revert check (constitution II)

Break each behaviour in the source, run its command from section 1, see the named test fail with the
symptom, restore it and see the test pass. Record each failing test name in the pull request.

| Behaviour removed                                                                       | Test that must fail                                                                                          |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `.enableRLS()` dropped from a table (edit the migration locally, then restore it)       | `ideas.test.ts`: `anon` or `authenticated` reads a row; `rowLevelSecurity.test.ts`                           |
| the votes' primary key replaced by a plain index                                        | `ideas.test.ts`: a second vote of one account is not refused                                                 |
| `ideas_title_check` or `ideas_description_check` widened                                | `ideas.test.ts`: 2, 81, 9 and 501 characters are refused                                                     |
| `ideas_decline_reason_check` or `ideas_review_check` dropped                            | `ideas.test.ts`: a declined idea with no reason and an approved one with no reviewer are refused             |
| `loadIdeasBoard` orders by votes only                                                   | `loadIdeasBoard.test.ts`: the two ideas with 2 votes are in id order, not oldest first                       |
| `loadIdeasBoard` drops the id tie-break                                                 | `loadIdeasBoard.test.ts`: two ideas with the same votes and date change order between reads                  |
| `loadIdeasBoard` selects every moderation state                                         | `loadIdeasBoard.test.ts`: a pending, a declined and a hidden idea are on the board                           |
| `loadIdeasBoard` reads a stored counter instead of counting rows                        | `loadIdeasBoard.test.ts`: a seeded vote row changes the count                                                |
| `loadIdeasBoard` ignores `IDEAS_BOARD_SIZE`                                             | `loadIdeasBoard.test.ts`: 101 ideas return 100                                                               |
| `loadIdeasBoard` selects `ideas.user_id`, or the username when `show_username` is false | `ideasPrivacy.test.ts` and `loadIdeasBoard.test.ts`: the key set, no author id, no anonymous name            |
| `loadIdeasBoard` copies the username instead of reading it                              | `loadIdeasBoard.test.ts`: a renamed author shows the new name                                                |
| `castIdeaVote` checks the idea, then inserts in a second statement                      | `castIdeaVote.test.ts`: an idea declined at once keeps no vote                                               |
| `castIdeaVote` drops `on conflict do nothing`                                           | `castIdeaVote.test.ts`: 100 requests of one account leave one row and none fails                             |
| `castIdeaVote` drops `moderation = 'approved'` from the guard                           | `castIdeaVote.test.ts`: a vote on a pending or declined idea is stored                                       |
| `castIdeaVote` drops `status <> 'done'`                                                 | `castIdeaVote.test.ts`: a vote on a "Feito" idea is stored                                                   |
| `withdrawIdeaVote` deletes any account's vote                                           | `withdrawIdeaVote.test.ts`: another account's vote is removed                                                |
| `withdrawIdeaVote` ignores "Feito"                                                      | `withdrawIdeaVote.test.ts`: an undo on a "Feito" idea changes the count                                      |
| `setIdeaVote` sends `idea_voted` for `unchanged`                                        | `setIdeaVote.test.ts`: no event for a repeated vote or undo                                                  |
| `setIdeaVote` sends the title or the username                                           | `setIdeaVote.test.ts`: exact properties                                                                      |
| `setIdeaVote` passes `refreshes` default and the list moves                             | `setIdeaVote.test.ts`: `refresh` is not called                                                               |
| `allowBusy` ignored on the actions                                                      | `setIdeaVote.test.ts`, `submitIdea.test.ts` (action): a fast-forwarding coach is refused                     |
| `allowBusy` also drops the closed-game answer                                           | `playerAction.test.ts`: `game_closed` still answers                                                          |
| `useIdeaVote` keeps the optimistic state after a refusal                                | `useIdeaVote.test.ts` and `voteButton.test.tsx`: the button returns to "Votar"                               |
| `useIdeaVote` sends a toggle instead of the desired state                               | `useIdeaVote.test.ts`: the action receives `voted: true`                                                     |
| `useIdeaVote` ignores a press while pending                                             | `useIdeaVote.test.ts`: one call for two presses                                                              |
| the vote button's `aria-pressed` removed                                                | `voteButton.test.tsx`                                                                                        |
| the board's notice removed or made dismissible                                          | `ideasScreen.test.tsx`: the notice shows above the list with no close control                                |
| a description rendered as HTML or as a link                                             | `ideasScreen.test.tsx`: no `b` or `a` element inside the description                                         |
| `submitIdea` counts before taking the account's lock                                    | `submitIdea.test.ts`: two submits at the 3rd slot store two                                                  |
| `submitIdea` counts only pending and approved ideas                                     | `submitIdea.test.ts`: declined ideas count toward the 3                                                      |
| `submitIdea` uses a calendar week                                                       | `submitIdea.test.ts`: an idea 6 days old still counts and one 7 days old does not                            |
| `submitIdea` stores the idea before refusing                                            | `submitIdea.test.ts`: the 4th stores nothing                                                                 |
| `submitIdea` stores the idea as approved                                                | `submitIdea.test.ts`: the idea is `pending` and absent from the board                                        |
| `nextIdeaSlot` returns the newest date plus 7 days                                      | `nextIdeaSlot.test.ts`                                                                                       |
| the username check after the lock, or missing                                           | `submitIdea.test.ts` (action): no row and no event for an account without a chosen username showing its name |
| `idea_submitted` sent for a refusal                                                     | `submitIdea.test.ts` (action): no event for the 4th, a short title or a username refusal                     |
| the title or the description trimmed after the length check, or stored untrimmed        | `submitIdea.test.ts` (league and action), `ideaText.test.ts`                                                 |
| `cleanIdeaText` keeps a NUL                                                             | `ideaText.test.ts`                                                                                           |
| `ideaForm` sends with a title under 3 characters                                        | `ideaForm.test.tsx`: no action call, the field error                                                         |
| `ideaForm` defaults to showing the name                                                 | `ideaForm.test.tsx`: "Anônimo" is selected by default                                                        |
| `ideaForm` lets the limit-reached form send                                             | `ideaForm.test.tsx`, `newIdeaScreen.test.tsx`: the button is inert and the message shows                     |
| the limit message's date format changed                                                 | `ideaMessages.test.ts`, `formatIdeaDate.test.ts`                                                             |
| `approveIdea` works on an approved idea, or does not record the reviewer                | `ideaChanges.test.ts`                                                                                        |
| `declineIdea` accepts an empty reason                                                   | `ideaActions.test.ts`: "Escreva o motivo da recusa.", the idea stays pending                                 |
| `declineIdea` deletes the votes                                                         | `ideaChanges.test.ts`, `ideaModerationFlow.test.ts`: the votes are stored and come back on re-approval       |
| `setIdeaStatus` works on a pending idea                                                 | `ideaChanges.test.ts`, `ideaActions.test.ts`: `not_allowed`                                                  |
| an admin action built without `adminAction`                                             | `ideaActions.test.ts`: a player and a visitor change the row                                                 |
| the admin check after the input is read                                                 | `ideaActions.test.ts`: an invalid input from a player answers `invalid_input`, not `not_found`               |
| `listIdeas` returns the author's email                                                  | `listIdeas.test.ts`: no `@`, no `email` key                                                                  |
| `listIdeas` hides the username of an anonymous idea                                     | `listIdeas.test.ts`: the admin sees it                                                                       |
| `countPendingIdeas` counts approved ideas                                               | `countPendingIdeas.test.ts`                                                                                  |
| the sidebar's "Ideias" count removed                                                    | `adminSidebar.test.tsx`, `adminPages.test.tsx`                                                               |
| `IdeasPage` without `requireAdmin`                                                      | `adminPages.test.tsx`: a non-admin gets the not-found page                                                   |
| the status of a changed idea cached on the board                                        | `ideaModerationFlow.test.ts`: the next board read shows the change; `ideasCode.test.ts`                      |
| a `'use cache'` directive in an ideas file                                              | `ideasCode.test.ts`                                                                                          |
| `getMyIdeas` takes the account from its input                                           | `getMyIdeas.test.ts`, `loadMyIdeas.test.ts`: another account's ideas are absent                              |
| `loadMyIdeas` omits the decline reason                                                  | `loadMyIdeas.test.ts`, `myIdeasScreen.test.tsx`: "Recusada: <motivo>"                                        |
| the quota line removed from "Minhas ideias"                                             | `myIdeasScreen.test.tsx`                                                                                     |
| `ideas_viewed` sent on every render                                                     | `ideasViewTracker.test.tsx`: sent once                                                                       |
| `header.ideas_link` not counted                                                         | `accountMenu.test.tsx`                                                                                       |
| the menu item before "What's new" or after "Sign Out"                                   | `accountMenu.test.tsx`: the order                                                                            |
| `'ideas'` missing from `playScreens.ts`                                                 | `playScreens.test.ts`                                                                                        |
| an ideas address added to `careerPaths`                                                 | `gamePaths.test.ts`: none is a career path                                                                   |
| `requireSessionPlayer` redirects a fast-forwarding player                               | `requireSessionPlayer.test.ts`, `page.test.tsx`                                                              |
| an idea chart removed                                                                   | `catalogCoverage.test.ts`, `ideaCharts.test.ts`                                                              |
| the privacy text loses an ideas line                                                    | `privacySectionsIdeas.test.ts`                                                                               |

## 3. Manual, in the Orca browser

Use Orca's browser so the owner can watch. For each screen step, compare the build with the board named
in `tasks.md` (the local boards, plan.md "Design source") at 1280 px and at 360 px, in the dark and in
the light theme (the header's theme control), and keep a screenshot of each; the admin screen has one
theme. In a shell used for the SQL steps:

```bash
export DB=postgresql://postgres:postgres@127.0.0.1:54422/postgres
```

1. **Setup**. `yarn db:reset` if the database is not fresh (the local account is an admin). Open the
   game for the session: `psql "$DB" -c "update feature_flags set enabled = true where key = 'game'"`
   and wait 15 seconds. Sign up `ana@example.test` and `bia@example.test` at
   `http://localhost:3000/play/signup` (the local Supabase does not ask for an email confirmation) and
   choose a username for each; give Ana a team at `/play/franchise` and leave Bia **with no career**.
   Use one window for the local admin and a private window for each of the others. Seed the board
   with approved ideas of different dates and votes (the SQL of the next step or the admin's queue).
2. **Entry** (US1). As Bia (no career), open the account menu: "Ideias" is between "What's new" and
   "Sign Out" (board `IdeiasMenu`); it opens `http://localhost:3000/play/ideas`, with no career bar. As
   Ana the same. Signed out, `/play/ideas` goes to `/play/login?returnUrl=%2Fplay%2Fideas` and, after
   signing in, comes back to the board. `psql "$DB" -c "update feature_flags set enabled = false where key = 'game'"`, wait 15 seconds: Ana goes to the maintenance page, the admin does not; turn it
   on again.
3. **Seed ideas** (US1, US3). As Ana send three ideas at `/play/ideas/new`; as the admin open
   `http://localhost:3000/admin/ideas`, approve them and set one to "Planejado" and one to "Feito".
   Or seed quickly:
   `psql "$DB" -c "insert into ideas (user_id, title, description, moderation, status, reviewed_by, reviewed_at, created_at) select id, 'Ideia ' || n, 'Uma descrição de exemplo da ideia ' || n, 'approved', 'voting', id, now(), now() - (n || ' days')::interval from users, generate_series(1, 6) n where username = '<local admin username>'"`.
4. **The board** (US1). The fixed notice sits above the list; the ideas are ordered by votes, the oldest
   first on a tie; the author reads as a username or "Anônimo"; the date is `DD/MM/AAAA`; the "Feito"
   idea shows "Encerrada" and its button does nothing. Compare with `IdeiasMural*` in the four views.
5. **Vote and undo** (US1). As Bia press "Votar" on an idea: the button turns red, "Votado", the count
   goes up by 1, the list does not move; reload: the order updates and the vote stays. Press it again:
   the count goes down by 1. Read the rows:
   `psql "$DB" -c "select idea_id, user_id from idea_votes"` has one row after a vote and none after
   the undo. Press "Votar" twice quickly: one row. From a second tab press "Votar" on the same idea:
   still one row.
6. **A refused vote** (US1). Decline the idea in `/admin/ideas` while Bia still has the board open, then
   press "Votar": "Esta ideia não está disponível para voto." under the idea and the button back to
   "Votar" (board `IdeiasErros`, "Voto recusado"); the rows are unchanged. Approve it again: the idea is
   back on the board with its votes.
7. **Mid-build preview** (US1). Before going on, show the owner the screenshots of steps 2 to 6 beside
   the boards and the decisions to confirm (plan Q1 to Q6).
8. **Send** (US2). As Ana open `/play/ideas/new`: the form matches `IdeiasEnviar*`. Type a 2-character
   title and a 501-character description: the counters read "N a mais", the fields show the errors,
   nothing is stored. Send a valid idea as "Anônimo" (the default): "Ideia enviada. Ela aparece no
   mural depois de aprovada."; the board does not show it; `psql "$DB" -c "select title, moderation, show_username from ideas order by created_at desc limit 1"` shows it `pending`. Type `<b>oi</b> https://exemplo.com` in a description: after approval it shows as plain text with no link.
9. **The weekly limit** (US2). Send two more; the form's page now says "Você já enviou 3 ideias nos
   últimos 7 dias. Você poderá enviar outra em DD/MM." with the button inert (board `IdeiasErros`,
   "Limite semanal"). Decline one in the admin: Ana still cannot send (declined ideas count). Move time
   on: `psql "$DB" -c "update ideas set created_at = created_at - interval '8 days' where user_id = (select id from users where username = '<ana>')"` and the form sends again.
10. **The lock** (US2). In `psql` run `begin; select id from users where username = '<ana>' for update;`
    and leave it open; submit an idea as Ana: the request waits; `commit;` and it answers (one
    stored). This is the manual proof of the account lock that the one-connection tests cannot make
    (plan, Risks).
11. **A username not chosen** (US2). Create an account through Google or set
    `update users set username_chosen = false where username = '<bia>'`: at `/play/ideas/new` choose
    "Mostrar meu nome de usuário": "Escolha seu nome de usuário para aparecer com ele." with the link
    "Escolher nome de usuário →"; "Anônimo" still sends. After choosing a name the link returns to
    the form.
12. **Admin** (US3). As the admin open `/admin/ideas` at 1280 and 360 px (board `IdeiasAdminLight`,
    `IdeiasAdminPhoneLight`: dark maroon sidebar, light content): the sidebar shows "Ideias" with the
    pending count on every admin page; the filters "Pendentes", "Aprovadas", "Recusadas" with counts;
    each row shows the author's username, "anônima no mural" or "mostra o nome no mural", the date and
    the text; "Recusar" without a reason shows "Escreva o motivo da recusa." and the idea stays;
    "Editar título" saves a new title; the status select changes the status; each change shows on the
    board at the next load. A non-admin opening `/admin/ideas` gets the not-found page.
13. **My ideas** (US4). As Ana open `/play/ideas/mine` from the board's link: "Aguardando aprovação",
    "Recusada: motivo" and "No mural" with the votes and the status, and the line "N de 3 ideias nos
    últimos 7 dias" (board `IdeiasMinhas*`). Bia never sees Ana's pending or declined ideas, on this
    page or on the board; with no idea Bia reads "Você ainda não enviou nenhuma ideia.".
14. **Privacy** (US5). Open the board's page source and the RSC payload (`view-source:` or the network
    tab): an anonymous idea has neither the author's username nor an account id, and no email appears
    anywhere on the page. With the local Supabase's REST address and the anon key,
    `curl "$SUPABASE_URL/rest/v1/ideas?select=*" -H "apikey: $SUPABASE_ANON_KEY"` and the same for
    `idea_votes` return `[]` or a permission error.
15. **States** (all stories). Stop the local database (`yarn db:stop`) and reload `/play/ideas`: the
    error state "Não foi possível carregar as ideias." with "Tentar de novo"; `yarn db:start` and the
    retry loads the board. Throttle the network to see the loading skeleton.
16. **360 px and keyboard**. Walk the board, the form, "Minhas ideias" and the admin at 360 px in both
    themes: every action is reachable, targets are at least 44 px, a very long word with no spaces
    breaks inside its box and does not widen the page; every action works by keyboard.

Record each step as pass or fail with a screenshot; list every deviation from the boards as
intentional (with the spec or plan line) or a gap to fix (`tasks.md`, the browser comparison tasks).

## 4. After the merge

- `/finish-issue RED-141` runs `/sync-dashboards` because the analytics changed (`contracts/dashboard.md`).
- Supabase's GitHub integration applies the migration to the real project on the push to `main`; the
  "Publish site" job waits for it (`docs/DATABASE_MIGRATIONS.md`).
- In PostHog, within a week: the visits (`ideas_viewed`), the ideas sent (`idea_submitted`), the votes
  (`idea_voted`) and the board-to-vote funnel (SC-007).
- Moderation outcomes (approved, declined, time to decide) are read from the table by query, as
  `126-weekly-queue` does:
  `select moderation, count(*), avg(reviewed_at - created_at) from ideas group by moderation`.
