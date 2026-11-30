# Quickstart: Light League, Friends Group by Code with a Group Ranking

Run from `.worktrees/red-132`. A new worktree needs `yarn install` and a copy of `.env` and
`.env.development.local` from the main checkout. Never start the site's dev server (`CLAUDE.md`).
Find the running one with `lsof -iTCP -sTCP:LISTEN` and the folder it serves with
`lsof -a -p <pid> -d cwd`. Section 3 needs it to serve this worktree; if it does not, stop and tell
the owner. The addresses below say `localhost:3000`; use the port the server printed. Test only
against the local Supabase (database on port 54422, `yarn db:start`).

## 1. Automated

```bash
# Database: the tables' RLS through anon and authenticated, the checks, the unique code
yarn workspace @endzone/database run test src/schema/groups.test.ts
yarn workspace @endzone/tools run test src/db/rowLevelSecurity.test.ts src/db/migrationFiles.test.ts
yarn workspace @endzone/tools run db:check-migrations origin/main

# Shared: the constants' users and the two input helpers
yarn workspace @endzone/shared run test src/utils/groupCode.test.ts src/utils/groupName.test.ts

# League: the pure rules, the points read, every service, the boards against the public ranking
yarn workspace @endzone/league run test src/domains/groups src/repositories/groups src/services/groups src/services/ranking src/domains/ranking

# Website, server project (PGlite): actions and readers
yarn workspace @endzone/website run test game/server/actions/groups game/server/actions/playerAction.test.ts game/server/data/groups game/server/session

# Website, site project: the landing, its layout, links, copy, analytics, the code scan, the privacy text
yarn workspace @endzone/website run test app/group app/sitemap.test.ts lib/groups lib/analytics lib/campaign components/accountOriginCapture components/groupInvitePage components/privacyPolicy

# Website, game project (jsdom, mocked trackEvent): screens, components, pages, the bar, sign-up and login
yarn workspace @endzone/website run test game/screens/groupsScreen game/screens/createGroupScreen game/screens/joinGroupScreen game/screens/groupScreen game/screens/groupNotFoundScreen game/screens/signupScreen game/screens/loginScreen game/components/groups game/components/career game/hooks/useCopyToClipboard game/lib/career game/lib/authSignUp.test.tsx game/navigation app/play/groups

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

`yarn test` across all workspaces is the final gate (the pre-push hook runs it). After a change to
the schema, `yarn db:generate` must write nothing.

## 2. Revert check (constitution II)

Break each behaviour in the source, run its command from section 1, see the named test fail with
the symptom, restore it and see the test pass. Record each failing test name in the pull request.

| Behaviour removed                                                                       | Test that must fail                                                                                          |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `.enableRLS()` dropped from a group table (edit the migration locally, then restore it) | `groups.test.ts`: `anon` or `authenticated` reads a row; `rowLevelSecurity.test.ts`                          |
| the code's check allows `0` or lower case                                               | `groups.test.ts`: `groups_code_check` refuses them                                                           |
| `buildGroupBoards` skips the members with no points                                     | `buildGroupBoards.test.ts` and `loadGroupPage.test.ts`: the zero-point member is listed last                 |
| `buildGroupBoards` gives an appended row `change: 'new'`                                | `buildGroupBoards.test.ts`: `change` 0                                                                       |
| `readGroupPointBuckets` keeps the `show_in_ranking` filter                              | `groupPointBuckets.test.ts` and `loadGroupPage.test.ts`: a member who left the public ranking is listed      |
| `readGroupPointBuckets` drops the admin exclusion                                       | `groupPointBuckets.test.ts`: an admin is not read                                                            |
| the group read uses its own week expression (Sunday instead of Monday)                  | `loadGroupPage.test.ts`: the game before this Monday is not on `week`                                        |
| `loadGroupPage` reads the members before checking the membership                        | `loadGroupPageAccess.test.ts`: the non-member's call reads only the membership; same answer as unknown group |
| `loadGroupPage` returns the email or `userId` in a row                                  | `groupPrivacy.test.ts`: no `@`, no `userId` key; `groupsCode.test.ts`                                        |
| `memberId` filled for a member's view                                                   | `groupPrivacy.test.ts` and `buildGroupBoards.test.ts`: only the owner's view                                 |
| `createGroup` counts the account's groups before taking the lock, or not at all         | `createGroup.test.ts`: the 4th group is refused, two creations at once make one                              |
| `createGroup` stores the name untrimmed or accepts 2 characters                         | `createGroup.test.ts` and `groupName.test.ts`                                                                |
| `createGroup` does not retry a taken code                                               | `createGroup.test.ts`: the generator's collision                                                             |
| `joinGroup` counts members before locking the group                                     | `joinGroupLimits.test.ts`: 21 joins at once end with 20 members                                              |
| `joinGroup` skips the account's lock                                                    | `joinGroupLimits.test.ts`: two joins at once from an account in 2 groups end at 3                            |
| `joinGroup` throws on a wrong code (the attempt rolls back)                             | `joinGroup.test.ts`: the attempt row stays                                                                   |
| a right code clears the attempts                                                        | `joinGroupLimits.test.ts`: four wrong, one right, the fifth wrong still locks                                |
| the lockout ignores a right code                                                        | `joinGroupLimits.test.ts`: locked with a right code adds nobody                                              |
| a locked join still writes an attempt                                                   | `joinGroupLimits.test.ts`: no new attempt row while locked                                                   |
| the attempts table stores the typed code                                                | `joinGroup.test.ts`: no column holds the code                                                                |
| "already a member" is checked after the 3-group limit                                   | `joinGroup.test.ts`: an account in 3 groups with a right code of one of them is `already_member`             |
| `username_not_chosen` is checked after the attempt                                      | `joinGroup.test.ts` (action): no attempt row for an account without a chosen username                        |
| `previewInvite` does not count a wrong code                                             | `previewInvite.test.ts`: 5 wrong previews lock the account                                                   |
| the landing reads `groups` for a visitor                                                | `getInviteLanding.test.ts`: no query reads `groups`; `page.test.tsx`: the visitor's HTML has no group name   |
| `leaveGroup` does not hand over ownership                                               | `leaveGroup.test.ts`: the earliest joined is the new owner                                                   |
| `leaveGroup` leaves an empty group                                                      | `leaveGroup.test.ts`: the group and its code are gone                                                        |
| `removeMember` does not check the caller is the owner                                   | `removeMember.test.ts`: `not_owner`, nothing changes                                                         |
| `removeMember` lets the owner remove themself                                           | `removeMember.test.ts`: `is_owner`                                                                           |
| `rotateGroupCode` keeps the old code working                                            | `rotateGroupCode.test.ts`: the old code is `wrong_code`                                                      |
| `allowBusy` ignored                                                                     | `playerAction.test.ts` and the groups actions' tests: a fast-forwarding coach creates                        |
| `allowBusy` also drops the closed-game answer                                           | `playerAction.test.ts`: `game_closed` still answers                                                          |
| `group_joined` sent for `alreadyMember`                                                 | `joinGroup.test.ts` (action): no event                                                                       |
| `group_created` carries the group's name                                                | `createGroup.test.ts` (action): exact properties                                                             |
| `group_invite_opened` sent on every render                                              | `inviteOpenedEvent.test.tsx`: sent once                                                                      |
| a group chart removed                                                                   | `catalogCoverage.test.ts`, `groupCharts.test.ts`                                                             |
| `AccountOriginCapture` removed from the group layout                                    | `app/group/layout.test.tsx`                                                                                  |
| `robots` dropped from the landing's metadata                                            | `app/group/[code]/page.test.tsx`: `noindex`                                                                  |
| `/group` added to the sitemap                                                           | `app/sitemap.test.ts`                                                                                        |
| the invite link loses `utm_source`, `utm_medium` or `utm_campaign`                      | `groupLinks.test.ts`, `readAccountOrigin.test.ts`                                                            |
| sign-up drops `returnUrl`                                                               | `signupScreen.test.tsx`, `authSignUp.test.tsx`                                                               |
| a `'use cache'` directive in a group file                                               | `groupsCode.test.ts`                                                                                         |
| "Grupos" missing from the bar, or not last                                              | `careerTabs.test.tsx`                                                                                        |
| a refusal's text changed                                                                | `groupMessages.test.ts`                                                                                      |
| the privacy text loses the groups lines                                                 | `privacySections.test.ts`                                                                                    |

## 3. Manual, in the Orca browser

Use Orca's browser so the owner can watch. For each screen step, compare the build with the board
named in `tasks.md` (the local boards, plan.md "Design source") at 1280 px and at 360 px, in the dark
and in the light theme (the header's theme control), and keep a screenshot of each. In a shell used
for the SQL steps:

```bash
export DB=postgresql://postgres:postgres@127.0.0.1:54422/postgres
```

1. **Setup**. `yarn db:reset` if the database is not fresh. Open the game for the session:
   `psql "$DB" -c "update feature_flags set enabled = true where key = 'game'"` and wait 15 seconds.
   The local account is an admin and is not listed on a group's boards (plan Q1), so use accounts
   that are not admins: sign up `ana@example.test`, `bia@example.test` and `caio@example.test` at
   `http://localhost:3000/play/signup` (the local Supabase does not ask for an email confirmation),
   choose a username for each if asked, and a different team for each at `/play/franchise`. Use one
   window per account (private windows for the others).
2. **The tab** (US1). On the Central the career bar ends with "Grupos"; it opens
   `http://localhost:3000/play/groups` and is the active tab there and on every group address (board
   `GruposChrome`, "Grupos" at the end). As Ana the list shows "Você ainda não está em nenhum grupo."
   with the two actions (the list board's empty state).
3. **Create** (US1). As Ana, "Criar grupo", type "Os Cornetas", create. The result shows the code and
   the link, each with "Copiar" that turns into "Copiado". Read the rows:
   `psql "$DB" -c "select g.id, g.name, g.code, u.username as owner from groups g join users u on u.id = g.owner_id"`
   and `psql "$DB" -c "select group_id, user_id from group_members"` show one group, its owner and
   one member. Try "ab" and a 31-character name: the field says so and nothing is stored. The link
   reads `http://localhost:3000/group/<CODE>?utm_source=group&utm_medium=invite&utm_campaign=<group id>`.
4. **List and create at 360 px** (US1). Resize to 360 px and walk the list (empty, and with 2 groups
   after step 7) and the create screen in both themes; the actions stack and fill the width, every
   target is at least 44 px, the career bar scrolls sideways to "Grupos".
5. **Join with a code** (US2). As Bia, "Entrar com código", type the code in lower case: she joins and
   lands on the group's ranking. Open the join screen again with the same code: "Você já está neste
   grupo." with "Abrir o grupo".
6. **Wrong codes and the lockout** (US2). As Caio, type a wrong code: "Código não encontrado. Confira
   com quem te convidou.". Four more times: the next try, even with the right code, shows "Muitas
   tentativas. Tente de novo em N minutos." with the field and the button disabled, and reloading
   the page keeps them disabled. `psql "$DB" -c "select user_id, attempted_at from group_join_attempts order by attempted_at"`
   has 5 rows and no typed code. Move time on with
   `psql "$DB" -c "update group_join_attempts set attempted_at = attempted_at - interval '16 minutes'"`
   and the right code joins (Caio leaves again in step 11's setup if the next steps need him outside).
7. **Full group and three groups** (US2). As Ana create a second group "Cheio" and note its code. Fill
   it to 20 with 19 filler accounts:
   `psql "$DB" -c "insert into auth.users (id, email) select gen_random_uuid(), 'fill' || g || '@example.test' from generate_series(1, 19) g"`
   then `psql "$DB" -c "insert into group_members (group_id, user_id) select (select id from groups where name = 'Cheio'), id from users where email like 'fill%@example.test'"`.
   A fourth account (or Caio after leaving his group) typing Cheio's code sees "Este grupo está cheio
   (20 de 20).". For the 3-group limit, give Bia two more groups owned by fillers:
   `psql "$DB" -c "insert into groups (name, code, owner_id) values ('Extra 1', 'AAAAAAAA', (select id from users where email = 'fill1@example.test')), ('Extra 2', 'BBBBBBBB', (select id from users where email = 'fill2@example.test'))"`,
   `psql "$DB" -c "insert into group_members (group_id, user_id) select g.id, u.id from groups g, users u where (g.name = 'Extra 1' and u.email in ('fill1@example.test', 'bia@example.test')) or (g.name = 'Extra 2' and u.email in ('fill2@example.test', 'bia@example.test'))"`.
   Bia is now in 3 groups: typing Cheio's code shows "Você já está em 3 grupos. Saia de um para criar
   ou entrar em outro.", and "Criar grupo" shows the same. Compare the error states with the board
   `GruposErros*`.
8. **Points** (US3). In Ana's, Bia's and Caio's windows, simulate the week-1 game from the Central
   (instant simulation), then close the week with "Continue to Next Week": points exist only after the
   week is closed, and a loss earns 0. Check the rows:
   `psql "$DB" -c "select u.username, sum(p.points) from career_game_points p join users u on u.id = p.user_id group by 1"`.
9. **The same ranking** (US3). Open "Os Cornetas" as Ana and as Bia: the same rows in the same order
   on "Semana", "Melhor temporada" and "Carreira", each one's own row highlighted, the team name under
   each username, "Dono" on Ana. Compare with the board `GruposRanking*`.
10. **A member with no career, and the public switch** (US3). Sign up `dani@example.test` without
    choosing a team, join "Os Cornetas": Dani is listed last with 0 points and "Sem carreira ainda"
    on all three tabs. Turn Bia's "show in ranking" switch off in her profile: she still appears in
    the group (and leaves the public `/ranking`).
11. **Nobody else reads it** (US4). An account that is not in "Os Cornetas" opens
    `http://localhost:3000/play/groups/<group id>`: "Grupo não encontrado." and no code. The data API
    returns nothing: with the API URL and the anon key from `supabase status`,
    `curl -s "<API URL>/rest/v1/groups?select=*" -H "apikey: <anon key>"` answers `[]`, and the same
    for `group_members` and `group_join_attempts`.
12. **The link** (US5). As Ana copy the invite link from the group's card. Read its parts: a `/group/`
    address with `utm_source=group`, `utm_medium=invite` and the group's id as `utm_campaign`.
13. **As a visitor** (US5). Open the link in a private window with no session: "Você foi convidado
    para um grupo no Redzone Boss." with "Entrar" and "Criar conta", and no group name or count. View
    the source: no group name, no member count and no group read; the code appears only inside the
    return addresses of "Entrar" and "Criar conta". The page is not in `http://localhost:3000/sitemap.xml`
    and its head has `robots` `noindex, nofollow`. Open the same address with a made-up code: the same
    page. Compare with the board `GruposConvite*`, "Visitante, sem sessão".
14. **Signed in** (US5). Open the link as an account that is not in the group: the group's name, "N de
    20 membros", the username line and "Entrar no grupo"; one tap joins and lands on the ranking. As a
    member: "Você já está neste grupo.". After the rotation of step 18, the old link answers "Código
    não encontrado.". (`group_invite_opened` needs `NEXT_PUBLIC_POSTHOG_KEY` locally; without it
    skip the network check, the test covers it.)
15. **The return after sign-up and sign-in** (US5). From the visitor view, "Criar conta": sign up a new
    account (`eva@example.test`); it lands on `/play/groups/join?code=<CODE>` with the code filled in,
    and one tap on "Entrar no grupo" joins. Repeat with "Entrar" for an existing account that is not a
    member.
16. **The owner's view** (US6). As Ana the board shows "Remover" on every row but hers and "Trocar
    código" in the invite card; as Bia neither shows. Compare with the board `GruposDono*`.
17. **Remove** (US6). "Remover" on Bia opens "Remover bia do grupo?"; Escape cancels; confirm: Bia is
    off all three tabs on the next render and the count drops. As Bia the group's old address answers
    "Grupo não encontrado." (the removed member's state of `GruposErros*`) and the group is not in her
    list. Bia can join again with the code.
18. **Rotate** (US6). "Trocar código", confirm: "Código trocado. O código antigo não vale mais." with
    the new code. The old code in the join screen answers "Código não encontrado."; the new one joins.
    The members stayed.
19. **Leave as a member** (US7). As Bia, "Sair do grupo", confirm: she lands on the list without the
    group; her points and account stand
    (`psql "$DB" -c "select count(*) from career_game_points where user_id = (select id from users where email = 'bia@example.test')"`).
20. **Leave as the owner and as the last member** (US7). With three or more members, Ana leaves: the
    member who joined first is now the owner on that account's screen ("dono: ..."). When the last
    member leaves, `psql "$DB" -c "select count(*) from groups where name = 'Os Cornetas'"` is 0 and
    the code answers "Código não encontrado.".
21. **The locks** (research R4, the residual risk). In a `psql "$DB"` session 1 run
    `begin; select id from users where email = 'bia@example.test' for update;` and keep it open. In
    the browser, as Bia, join a group with a right code: the request waits. Run `rollback;` in session
    1: the join completes. This shows the account lock serialises that account's joins on a real
    connection, which PGlite cannot.
22. **Closed game** (US2 edge). Set the flag back (`psql "$DB" -c "update feature_flags set enabled = false where key = 'game'"`, wait 15 seconds): a non-invited,
    non-admin account on `/play/groups` goes to `/maintenance`; the same account opening a `/group/<CODE>`
    link goes to `/maintenance`; a visitor still sees the landing; a member of a group can still leave
    through the action (it is not gated).

## 4. After the merge

- `/finish-issue RED-132` runs `/sync-dashboards`; in Redzone's PostHog the engagement dashboard
  shows "Grupos: criados, entradas e convites abertos por dia", "Entradas em grupos por forma",
  "Do convite à entrada no grupo" and "Tamanho dos grupos ao entrar".
- Read one real invite open in PostHog: the visitor's person properties show `$initial_utm_source`
  `group` (with `ACCOUNT_ORIGIN_ENABLED` still `false`, this is where the invite's origin is read;
  `users.signup_utm_source` stays null for that account).
- Failed attempts are read by query, not by event (the spec's Measurement; rows are kept 7 days):
  `select date_trunc('day', attempted_at), count(*) from group_join_attempts group by 1`.
