---
description: 'Task list for RED-132: light league, friends group by code with a group ranking'
---

# Tasks: Light League, Friends Group by Code with a Group Ranking

**Input**: Design documents from `specs/132-light-friends-league/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing before
its code. The revert check in `quickstart.md` section 2 proves each one fails with the behaviour
removed.

**Organization**: grouped by user story in the spec's priority order. The migration and its access
test come first (Phase 2). Paths are from the repository root; `W/` stands for `packages/website/`,
`G/` for `packages/website/game/`, `L/` for `packages/league/src/`, `S/` for
`packages/shared/src/`, `D/` for `packages/database/src/`. Test commands:
`yarn workspace @endzone/<shared|database|league|tools> run test <path>` and
`yarn workspace @endzone/website run test <path>` (the `server` project for `G/server/**`, `site`
for `W/app` outside `play`, `W/lib` and `W/components`, `game` for the rest of `G/` and `W/app/play`).
Server tests read `serverEventsForTest('<event>')` (`@game/server/testing/testAnalytics`); browser
tests mock `@/lib/analytics/trackEvent`; site-project tests of client components start with
`// @vitest-environment jsdom`. A league or server test arranges accounts with `accountForTest` or
`signUpForTest`, groups and points with `groupForTest` and `pointsForTest` (T021), never with the
services under test. Add no comment that narrates a task or cites an FR or task ID; a comment is
only for a non-obvious why. Never start the site's dev server. Do not touch `packages/engine/**`,
`L/domains/ranking/**`, `L/services/ranking/**`, `W/app/ranking/**`, `W/app/sitemap.ts`,
`W/app/robots.ts`, `W/proxy.ts`, `W/lib/campaign/**`, `W/components/accountOriginCapture/**` or any
existing migration.

**Design source**: the boards are local and unpublished
(`specs/132-light-friends-league/artboards/`, plan.md "Design source"). Every UI task builds from
`GruposScreen.dc.html`'s markup and values and the board's note in `canvas.additions.json`. The
reference boards could not be rendered, so each story's browser comparison task reads those files,
builds the screen, and checks it in the Orca browser at **1280 px and 360 px**, dark and light, with
a screenshot of the build at each size and theme kept for the pull request (not committed).

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a working worktree and a green baseline

- [x] T001 In `.worktrees/red-132`, run `yarn install` and copy `.env` and `.env.development.local` from the main checkout; run `yarn db:start` if the local Supabase is not up; find the running dev server with `lsof -iTCP -sTCP:LISTEN` and `lsof -a -p <pid> -d cwd` and confirm it serves this worktree (if it does not, stop and tell the owner; never start it)
- [x] T002 Run the baseline and record any failure that exists before a change: `yarn workspace @endzone/database run test src/schema`, `yarn workspace @endzone/league run test src/domains/ranking src/services/ranking`, `yarn workspace @endzone/tools run test src/db/rowLevelSecurity.test.ts`, `yarn workspace @endzone/website run test lib/analytics game/components/career game/lib/career game/navigation game/server/actions/playerAction.test.ts game/screens/signupScreen game/screens/loginScreen app/sitemap.test.ts`

**Checkpoint**: baseline known

---

## Phase 2: Foundational

**Purpose**: the migration and its access test first, then the shared constants, the pure rules, the repositories, and the website's addresses, copy, links, options and measurement definitions that every story uses

**⚠️ CRITICAL**: no user story work begins before this phase is green

### Tables, RLS and migration (FR-015, FR-017, FR-002, FR-001)

- [x] T003 Write `D/schema/groups.test.ts` on `createTestDatabase()`, with accounts from SQL as in `D/schema/seasonCards.test.ts` and `D/schema/usersPolicy.test.ts`: seed a group, two memberships and an attempt as the superuser; read each of the three tables as `anon` and as `authenticated` with `request.jwt.claim.sub` set to a member, and see no row; an `insert` into each as `authenticated` and as `anon` fails with `row-level security|permission denied`; a name of 2, 31 characters or with a leading space fails `groups_name_check` and 3 and 30 characters pass; a code in lower case, of 7 characters or with `0`, `O`, `1`, `I` or `L` fails `groups_code_check`; a second group with the same code fails `groups_code_unique`; the same member twice fails the primary key; deleting a group deletes its members and keeps `group_join_attempts`; an attempt row holds only an id, an account and a time; see it fail for the missing tables
- [x] T004 Create `D/schema/groups.ts` (`groups`, `groupMembers`, `groupJoinAttempts` with the columns, indexes, checks and foreign keys of `data-model.md`, each `.enableRLS()`; `enumCheck`-style literal checks written with `check()` and `sql.raw`) and add `export * from './groups';` to `D/schema/schema.ts`
- [x] T005 Run `yarn workspace @endzone/tools run db:generate --name friend_groups`; read `supabase/migrations/<ts>_friend_groups.sql`: three `CREATE TABLE`, `ENABLE ROW LEVEL SECURITY` on all three, the foreign keys (cascade only on `group_members.group_id`), the unique index, the other indexes, the two checks, nothing else and no statement from `docs/DATABASE_MIGRATIONS.md` rule 3; keep the new `supabase/migrations/meta/_journal.json` and `<ts>_snapshot.json`; never edit an applied migration; run `yarn db:reset`, then T003 (green), `yarn workspace @endzone/tools run test src/db/rowLevelSecurity.test.ts src/db/migrationFiles.test.ts` and `yarn workspace @endzone/tools run db:check-migrations origin/main`

### Shared constants, types and input helpers (FR-001 to FR-003, FR-008)

- [x] T006 [P] Create `S/constants/groups.ts` with `GROUP_MEMBER_LIMIT = 20`, `GROUPS_PER_ACCOUNT_LIMIT = 3`, `GROUP_NAME_MIN_LENGTH = 3`, `GROUP_NAME_MAX_LENGTH = 30`, `GROUP_CODE_LENGTH = 8`, `GROUP_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'`, `JOIN_ATTEMPT_LIMIT = 5`, `JOIN_ATTEMPT_WINDOW_MINUTES = 15`, `JOIN_ATTEMPT_RETENTION_DAYS = 7`
- [x] T007 [P] Create `S/types/groups.ts` with `GroupRefusalCode`, `GroupSummary`, `GroupRankingRow`, `GroupRankingBoard`, `GroupPage` and `GroupInvitePreview` of `data-model.md`
- [x] T008 [P] Write `S/utils/groupCode.test.ts`: `normalizeGroupCode` upper-cases `k7m4qx9p`, trims and drops spaces and dashes (`k7m4-qx9p `), and returns `null` for 7 or 9 characters and for any of `0`, `O`, `1`, `I`, `L`; `isGroupCode` accepts exactly the 31-symbol alphabet at 8 characters
- [x] T009 Create `S/utils/groupCode.ts` with `normalizeGroupCode` and `isGroupCode` over `GROUP_CODE_ALPHABET` and `GROUP_CODE_LENGTH`; T008 passes
- [x] T010 [P] Write `S/utils/groupName.test.ts`: `cleanGroupName` trims, keeps 3 and 30 characters, returns `null` for 2, 31, empty and only spaces, counts a multi-byte character (`ç`) as one
- [x] T011 Create `S/utils/groupName.ts` with `cleanGroupName`; T010 passes

### League pure rules (FR-002, FR-005, FR-008, FR-010, FR-011, FR-012)

- [x] T012 [P] Write `L/domains/groups/groupCode/newGroupCode.test.ts`: 1000 codes are 8 characters of the alphabet, none holds `0`, `O`, `1`, `I` or `L`, they are not all equal; on `createTestDatabase()` each of 200 codes inserts through `groups_code_check`, and the check's definition (`pg_get_constraintdef`) contains `GROUP_CODE_ALPHABET`
- [x] T013 Create `L/domains/groups/groupCode/newGroupCode.ts` (`randomInt` over the alphabet per character); T012 passes
- [x] T014 [P] Write `L/domains/groups/joinLockout/joinLockout.test.ts`: 4 attempts in the window is not locked; 5 is locked with the minutes `ceil((oldest + 15 min - now))`, never below 1; the lock ends when the oldest attempt is 15 minutes old; attempts older than the window are ignored; with no attempts, not locked
- [x] T015 Create `L/domains/groups/joinLockout/joinLockout.ts`; T014 passes
- [x] T016 [P] Write `L/domains/groups/nextOwner/nextOwner.test.ts`: the earliest `joinedAt` wins; equal times go to the smaller `userId`; an empty list gives `null`
- [x] T017 Create `L/domains/groups/nextOwner/nextOwner.ts`; T016 passes
- [x] T018 Write `L/domains/groups/buildGroupBoards/buildGroupBoards.test.ts`: for the same buckets and users, the ranked prefix of each board equals `buildBoards`'s `everyone` rows (position, change, points, order); a member with no bucket is appended after the ranked ones with `points` 0, `change` 0 and positions continuing; appended members are in username order; the three boards each list every member; a member with points only in an earlier week is ranked on `season` and `career` and appended on `week`; two members with equal points keep the tie-break order; `isMe` marks only the viewer's row; `memberId` is filled only when the viewer is the owner and only on other members' rows; no row has a `userId` key; `startsAt` and `resetsAt` equal `buildBoards`'s; see it fail
- [x] T019 Create `L/domains/groups/buildGroupBoards/types.ts` (`GroupBoardsInput`) and `buildGroupBoards.ts` as in `contracts/services.md`; T018 passes; `L/domains/ranking/**` is unchanged

### League repositories and test helpers (FR-003, FR-008, FR-010, FR-012)

- [x] T020 Move the week-start SQL expression of `readPointBuckets` into `L/repositories/ranking/weekStartSql.ts` and import it in `L/repositories/ranking/rankingRows.ts`; `L/services/ranking/ranking.test.ts` and `L/domains/ranking/buildBoards/buildBoards.test.ts` pass unchanged
- [x] T021 Create `L/testing/groupForTest.ts` with `groupForTest(db, { ownerId, name?, code?, memberIds? })` (a group, its owner and members with increasing `joined_at`, returning `{ id, code }`) and `pointsForTest(db, career, { points, recordedAt })` (one `career_game_points` row for one of the career's games), written with SQL or Drizzle
- [x] T022 Write `L/repositories/groups/groupPointBuckets.test.ts`: the member's buckets match `readPointBuckets` for the same visible member; a member who set `show_in_ranking` to false is still read; an admin member is not read; a non-member's points are not read; points of two seasons and two weeks come back as separate buckets; an empty `userIds` returns `[]`; see it fail
- [x] T023 Create `L/repositories/groups/groupPointBuckets.ts` (`readGroupPointBuckets`); T022 passes
- [x] T024 [P] Create `L/repositories/groups/lockGroupAccount.ts` (`lockGroupAccount(tx, userId)`: `select id from users where id = ? for update`)
- [x] T025 [P] Create `L/repositories/groups/groupRows.ts` (`insertGroup` with `on conflict (code) do nothing returning`, `selectGroupById`, `selectGroupByCode`, `selectGroupByCodeForUpdate`, `selectGroupByIdForUpdate`, `updateGroupCode`, `updateGroupOwner`, `deleteGroup`)
- [x] T026 [P] Create `L/repositories/groups/groupMemberRows.ts` (`insertMember`, `deleteMember`, `selectMembers`, `countMembers`, `countGroupsOf`, `selectMembershipsOf`, `selectMembersOfGroups`)
- [x] T027 [P] Create `L/repositories/groups/joinAttemptRows.ts` (`insertAttempt`, `selectAttemptsSince`, `deleteAttemptsBefore`, every account's rows older than the retention)
- [x] T028 Create `L/services/groups/types.ts` with the result unions of `contracts/services.md`

### Website: addresses, copy, links, options and session (FR-007, FR-018, FR-022, FR-023)

- [x] T029 [P] In `G/navigation/gamePaths.test.ts`, add: `groups`, `groupsNew`, `groupsJoin()` and `groupsJoin('K7M4QX9P')` (`/play/groups/join?code=K7M4QX9P`), `group(id)` and `group(id, 'season')` (`?board=season`; `week` adds nothing); each is accepted by `isGameReturnUrl`; see it fail
- [x] T030 Add the four entries to `G/navigation/gamePaths.ts`; T029 passes
- [x] T031 [P] Write `W/lib/groups/groupMessages.test.ts`: every refusal text of `contracts/copy.md` word for word, `locked` for 12 minutes and for 1 ("em 1 minuto"), and the text of each `GroupRefusalCode` is distinct
- [x] T032 Create `W/lib/groups/groupMessages.ts` (`groupRefusalMessage(code, minutes?)` and the other fixed texts); T031 passes
- [x] T033 [P] Write `W/lib/groups/groupLinks.test.ts`: `groupInviteUrl('https://x.test', 'K7M4QX9P', id)` is `https://x.test/group/K7M4QX9P?utm_source=group&utm_medium=invite&utm_campaign=<id>`; `readCampaign` of its search returns those three values; the `utm_campaign` is at most 100 characters; `groupInvitePath(code)` is `/group/<code>`
- [x] T034 Create `W/lib/groups/groupLinks.ts` (`groupInvitePath`, `groupInviteUrl`); T033 passes
- [x] T035 [P] In `G/server/actions/playerAction.test.ts`, add: a fast-forwarding player gets `career_busy` as before; with `allowBusy: true` the change runs for the same player; with `allowBusy: true` a closed game still answers `game_closed` to a player who is neither invited nor admin; see it fail
- [x] T036 Add `allowBusy?: boolean` to `PlayerActionOptions` in `G/server/actions/types.ts` and skip the busy answer in `G/server/actions/playerAction.ts` when it is set; T035 passes
- [x] T037 [P] Write `G/server/session/requireSessionPlayer.test.ts`: no session redirects to the login with the return address; a closed game for a player neither invited nor admin redirects to `/maintenance`; a fast-forwarding player, a player with no career and a dismissed one are all returned with no redirect; see it fail
- [x] T038 Add `requireSessionPlayer(returnUrl)` to `G/server/session/requirePlayer.ts`; T037 passes

### Measurement definitions (FR-027, constitution VI)

- [x] T039 Write `W/lib/analytics/dashboards/groupCharts.test.ts` (as `agendaCharts.test.ts`): `groups_created_joined_daily` has the three series with labels "Criados", "Entradas", "Convites abertos"; `group_joins_by_via` breaks `group_joined` down by `via` with `ActionsBarValue`; `group_invite_to_join_funnel` has `group_invite_opened` then `group_joined` with `via` `link` and a 7-day window; `group_size_at_join` breaks `group_joined` down by `member_count`; the four sit on `ENGAGEMENT_DASHBOARD` after the coaching charts; see it fail
- [x] T040 Add `group_created`, `group_joined` and `group_invite_opened` to `W/lib/analytics/eventProperties.ts` and `eventCatalog.ts` and `groups` to `W/lib/analytics/featureCatalog.ts` as in `contracts/events.md`; run `catalogCoverage.test.ts` and see it fail for the three events on no chart
- [x] T041 Create `W/lib/analytics/dashboards/groupCharts.ts` (`GROUP_CHARTS`, built with `trendsChart` and `funnelChart`, Portuguese text of `contracts/dashboard.md`), spread `...GROUP_CHARTS` after `...COACHING_CHARTS` in `W/lib/analytics/dashboards/engagementDashboard.ts`, update `__snapshots__/existingDashboards.test.ts.snap` with `vitest -u` and read the diff: it adds exactly the four charts; T039 and `catalogCoverage.test.ts` pass

**Checkpoint**: tables, RLS test, shared rules and the website's foundation are green; every story can start

---

## Phase 3: User Story 1 - Create a group and invite friends (Priority: P1) 🎯 MVP

**Goal**: a coach opens "Grupos", creates a group and gets its code and invite link to copy; the list shows the account's groups.

**Independent Test**: create a group on a test database and check the group, the owner as first member, the code format and `group_created`; open `/play/groups` and `/play/groups/new` in the browser and create one.

### Tests for User Story 1 ⚠️ (write first, see them fail)

- [x] T042 [P] [US1] Write `L/services/groups/createGroup.test.ts`: creates the group, the owner as owner and only member, the name trimmed, a code that passes `isGroupCode`; names of 3 and 30 characters pass the real `groups_name_check` and 2 and 31 throw `BadRequestError` writing nothing; the 4th group of an account with 3 (owned and joined mixed) is `refused` `group_limit` and nothing is created; two creations at once for an account with 2 groups make one group; a generator that first returns an existing code and then a fresh one stores the fresh one; `groupsOfAccount` is the count after
- [x] T043 [P] [US1] Write `L/services/groups/listPlayerGroups.test.ts`: an account with 0 groups gets `[]`; with 3 gets 3 summaries with name, `isOwner`, `memberCount` and `weekPosition` from the week board; an admin member's `weekPosition` is `null`; a member with no points is last; a removed membership is not listed; the number of queries does not grow with the number of groups (`D/testing/queryCounter.ts`)
- [x] T044 [P] [US1] Write `G/server/actions/groups/createGroup.test.ts` (as `seasonCard/createSeasonCard.test.ts`): ok data `{ id, name, code, groupsOfAccount }` and exactly one `group_created` with `{ group_id, groups_of_account }`; a name of 2 characters answers `invalid_input` with the name message and sends nothing; an account with `username_chosen = false` answers `not_allowed` with code `username_not_chosen`, the text of FR-023, and nothing stored or sent; the 4th group answers `group_limit` with its text; a signed-out visitor answers `not_signed_in`; a closed game answers `game_closed`; a dismissed coach and a fast-forwarding coach both create
- [x] T045 [P] [US1] Write `G/server/data/groups/getGroupsPage.test.ts`: the summaries of the signed-in player; a player with no career and a dismissed player read theirs; the serialised answer holds no email, display name or account id
- [x] T046 [P] [US1] Extend `G/components/career/careerBar/careerBar.test.tsx`, `G/lib/career/careerPaths.test.ts` and add `G/components/career/careerBar/components/careerTabs/careerTabs.test.tsx`: "Grupos" is the last tab, after Renewals and Draft when they show, links to `/play/groups`, is `aria-current` on `/play/groups`, `/play/groups/new` and `/play/groups/<id>`; `isCareerPath` is true for those and false for `/play/groupsx`; `W/lib/analytics/playScreens.test.ts` (unchanged) fails as soon as `W/app/play/groups` exists until `'groups'` is added to `PLAY_SCREENS`
- [x] T047 [P] [US1] Write `G/screens/groupsScreen/groupsScreen.test.tsx`: the heading, "Compare seus pontos com amigos. Cada um joga na sua carreira.", "2 de 3 grupos" for two groups; a row per group with name, the "Dono" pill only for an owned one, "8 membros · você é o 4º da semana", "Abrir →" linking `gamePaths.group(id)`; "5 membros" alone when `weekPosition` is `null`; the empty state "Você ainda não está em nenhum grupo." with the two actions; "Criar grupo" and "Entrar com código" link to `groupsNew` and `groupsJoin()`; each action and link is at least 44 px (class check) and reachable by keyboard
- [x] T048 [P] [US1] Write `G/screens/createGroupScreen/createGroupScreen.test.tsx` (with mocked `createGroup` and `trackEvent` not needed): "Nome do grupo" field, the helper line, "Seu nome de usuário **name** aparece para os membros. Seu e-mail nunca aparece."; a name under 3 characters shows the name message and does not call the action; success shows the group's name with "Dono", the code and the link (`groupInviteUrl` on the page's origin) each with "Copiar", and "Abrir o grupo" to `gamePaths.group(id)`; a refusal shows its text in a `role="alert"`; `username_not_chosen` also shows "Escolher nome de usuário" linking `gamePaths.username`; the button is disabled while sending
- [x] T049 [P] [US1] Write `G/hooks/useCopyToClipboard/useCopyToClipboard.test.ts` and `G/components/groups/copyField/copyField.test.tsx`: `copy` writes to `navigator.clipboard`, the state is `copied` for 2 seconds (fake timers) then `idle`, a rejected write gives `refused`; the field shows "Copiar" then "Copiado", and on `refused` selects its text; the label is associated with the field
- [x] T050 [P] [US1] Write `W/app/play/groups/page.test.tsx`, `W/app/play/groups/new/page.test.tsx` and `G/components/groups/groupsViewTracker/groupsViewTracker.test.tsx` (as `W/app/play/market/page.test.tsx`): the list page calls `requireSessionPlayer(gamePaths.groups)`, renders the screen with the groups and publishes the hub when the player has an active career and `null` otherwise; the create page redirects an account with `usernameChosen` false to `gamePaths.username` with `returnUrl`; the tracker sends `feature_used` with `{ feature: 'groups' }` once, even when rendered twice

### Implementation for User Story 1

- [x] T051 [US1] Create `L/services/groups/createGroup.ts` (lock the account, count, refuse at 3, insert the group retrying on a collision up to 5 times, insert the owner) per `contracts/services.md`; T042 passes
- [x] T052 [US1] Create `L/services/groups/listPlayerGroups.ts` (memberships, every member of them, one `readGroupPointBuckets` and one `readRankedUsers` over the union, `buildGroupBoards` per group, the viewer's week position); T043 passes
- [x] T053 [US1] Create `G/server/actions/groups/createGroup.ts` (`'use server'`, `playerAction` with `{ name: 'createGroup', allowDismissed: true, allowBusy: true }`, the name schema, `username_not_chosen` and `group_limit` as `ActionRefusal`s with their `code`, `captureServerEvent(player, 'group_created', ...)`); T044 passes
- [x] T054 [US1] Create `G/server/data/groups/getGroupsPage.ts`; T045 passes
- [x] T055 [US1] Add the "Grupos" tab to `G/components/career/careerBar/components/careerTabs/careerTabs.tsx`, and the prefix rule to `G/lib/career/careerPaths.ts`; T046 passes
- [x] T056 [P] [US1] Create `G/hooks/useCopyToClipboard/useCopyToClipboard.ts` and `G/components/groups/copyField/copyField.tsx`, `types.ts`; T049 passes
- [x] T057 [P] [US1] Create `G/components/groups/groupsViewTracker/groupsViewTracker.tsx`, `types.ts`
- [x] T058 [P] [US1] Create `G/components/groups/groupListItem/groupListItem.tsx`, `G/components/groups/groupList/groupList.tsx`, `G/components/groups/emptyGroups/emptyGroups.tsx` and `G/components/groups/groupActions/groupActions.tsx`, each with `types.ts`, from the board's `list` view
- [x] T059 [US1] Create `G/screens/groupsScreen/groupsScreen.tsx`, `types.ts`; T047 passes
- [x] T060 [P] [US1] Create `G/components/groups/createGroupForm/createGroupForm.tsx`, `G/components/groups/createdGroupCard/createdGroupCard.tsx` and `G/screens/createGroupScreen/createGroupScreen.tsx`, each with `types.ts`; T048 passes
- [x] T061 [US1] Create `W/app/play/groups/page.tsx`, `loading.tsx`, `error.tsx` (a client boundary with "Tentar de novo") and `W/app/play/groups/new/page.tsx`, and add `'groups'` to `W/lib/analytics/playScreens.ts` in the same change; T050 passes; `W/lib/analytics/playScreens.test.ts` passes
- [x] T062 [US1] Browser comparison, 1280 px and 360 px, dark and light, in the Orca browser (`quickstart.md` 3, steps 1 to 4): build the list (2 groups, then the empty account) and the create screen (form, then result with "Copiado") and compare with `GruposListaDark/Light/PhoneDark/PhoneLight` and `GruposCriarDark/Light/PhoneDark/PhoneLight` through `GruposScreen.dc.html` `view="list"` and `view="create"` and `GruposChrome.dc.html` (the tab); check the tab's place, the padding (`16 px` on a phone, `20 px` otherwise), the `max-width: 1040px` column, the two-column create layout that stacks at 360 px, 44 px targets, the focus ring; save a screenshot of each of the 8 states; list every deviation as intentional or a gap, and fix the gaps _Orca QA on 2026-11-30, screenshots in scratchpad qa132._

**Checkpoint**: US1 works alone: groups can be created and listed, `group_created` is sent, the tab opens the list

---

## Phase 4: User Story 2 - Join a group with a code (Priority: P1)

**Goal**: a friend types the code and becomes a member; a wrong code, a full group, three groups, an already-joined group and too many attempts each get a clear message.

**Independent Test**: on a test database, join with a right code, a wrong code, into a full group and past the attempt limit; in the browser, join with the code from US1.

### Tests for User Story 2 ⚠️

- [x] T063 [P] [US2] Write `L/services/groups/joinGroup.test.ts`: a right code in lower and in upper case joins once and returns the member count; the same account again is `already_member` and changes nothing; a wrong code is `refused` `wrong_code` and the attempt row stays after the transaction; a malformed code is also `wrong_code` and counts; a group with 20 members is `group_full` and the account is not added; an account in 3 groups is `group_limit` and not added, while a right code for a group it is already in is `already_member`; a rotated-out code (set by `groupForTest`) is `wrong_code`; the attempt row holds only the account and the time (no column holds the code)
- [x] T064 [P] [US2] Write `L/services/groups/joinGroupLimits.test.ts`: four wrong codes then a right one joins and the count is not cleared, a fifth wrong code then locks; with 5 wrong codes a right code answers `locked` with the minutes, adds no member and no attempt row; 15 minutes later (the `now` argument) the right code joins; attempts older than 15 minutes stop counting but stay, and attempts older than 7 days, of any account, are deleted by the next join; `readJoinLock` returns the minutes or `null` and writes nothing; 21 accounts joining a group of 1 at once end with exactly 20 members and the others `group_full`; one account joining 2 groups at once while in 2 ends in 3 groups, one join `group_limit`
- [x] T065 [P] [US2] Write `G/server/actions/groups/joinGroup.test.ts`: ok `{ groupId, memberCount, alreadyMember: false }` and exactly one `group_joined` with `{ group_id, via, member_count }` for `code` and for `link`; `alreadyMember: true` and no event; each refusal answers `not_allowed` with its code and the text of FR-023 and sends nothing; `locked` carries the minutes in its text; an account with `username_chosen = false` is refused with `username_not_chosen` and no attempt row is written; signed-out, closed-game and a fast-forwarding or dismissed coach as in T044
- [x] T066 [P] [US2] Write `G/server/data/groups/getJoinPage.test.ts`: a valid `?code=` is normalised and returned, an invalid one gives `''`; `lockedMinutes` is `null` or the minutes left; reading writes nothing
- [x] T067 [P] [US2] Write `G/screens/joinGroupScreen/joinGroupScreen.test.tsx`: the field is monospace, 8 characters at most, shows upper case, prefilled from `initialCode`; "Ao entrar, seu nome de usuário e seus pontos aparecem para os membros do grupo."; a success navigates to `gamePaths.group(id)`; each refusal shows its text in a `role="alert"` with its action (Ver meus grupos for `group_limit`, Escolher nome de usuário for `username_not_chosen`); `alreadyMember` shows "Você já está neste grupo." with "Abrir o grupo"; a locked state (from the page or from a `locked` answer) disables the field and the button and shows the minutes; `via` is `link` when `fromLink` and `code` otherwise
- [x] T068 [P] [US2] Write `W/app/play/groups/join/page.test.tsx`: `requireSessionPlayer` with the join address, the username redirect keeps `returnUrl`, the screen gets `initialCode`, `lockedMinutes` and `fromLink`

### Implementation for User Story 2

- [x] T069 [US2] Create `L/services/groups/joinGroup.ts` (one transaction: lock the account, prune (older than 7 days), `joinLockout`, normalise, `selectGroupByCodeForUpdate`, the refusal order of `data-model.md`, insert; refusals returned as values) and `L/services/groups/readJoinLock.ts`; T063 and T064 pass
- [x] T070 [US2] Create `G/server/actions/groups/joinGroup.ts` (`'use server'`, input `{ code, via }`, `username_not_chosen` before the service, the refusals as `ActionRefusal`s with their code, `group_joined` only for a new member); T065 passes
- [x] T071 [US2] Create `G/server/data/groups/getJoinPage.ts`; T066 passes
- [x] T072 [P] [US2] Create `G/components/groups/groupRefusalNotice/groupRefusalNotice.tsx`, `types.ts` (the alert and the action each code offers)
- [x] T073 [P] [US2] Create `G/components/groups/joinCodeForm/joinCodeForm.tsx`, `types.ts` and `G/screens/joinGroupScreen/joinGroupScreen.tsx`, `types.ts`; T067 passes
- [x] T074 [US2] Create `W/app/play/groups/join/page.tsx`; T068 passes
- [x] T075 [US2] Browser comparison, 1280 px and 360 px, dark and light (`quickstart.md` 3, steps 5 to 7): the join screen idle, with a wrong code, a full group, locked (a field and a button disabled, with the minutes), already in 3 groups, already a member and username not chosen; compare with `GruposEntrar*` and `GruposErros*` through `GruposScreen.dc.html` `view="join"` and `view="errors"` (the red focus ring and `2px` border of the code field, `22px` and `6px` letter spacing, the error cards' `4px` left border and colours per kind); save a screenshot per state and size; list every deviation and fix the gaps _Orca QA on 2026-11-30, screenshots in scratchpad qa132._

**Checkpoint**: US1 and US2 work together and each alone: a code from US1 joins in US2

---

## Phase 5: User Story 3 - See the group's ranking (Priority: P1)

**Goal**: a member sees the three boards of the group, each member's points from their own career, the same rows for every member, their own row marked.

**Independent Test**: two accounts with their own careers and games join one group (arranged with `groupForTest`); both read the same three boards.

### Tests for User Story 3 ⚠️

- [x] T076 [P] [US3] Write `L/services/groups/loadGroupPage.test.ts` with two accounts' careers on `careerSeasonForTest` and points from `pointsForTest`: both members read the same rows in the same order on `week`, `season` and `career` with their own `isMe`; a game recorded before this Monday 00:00 UTC is on `season` and `career` and not on `week`, and one after it is on all three; a member with no career and one who never played are listed last with 0 points; two members with equal points keep the public tie-break; a member whose `show_in_ranking` is false is listed; an admin member is not listed but counts in `memberCount`; for visible members the order equals `loadRankingBoards`'s for the same points; the group's `ownerUsername`, `memberCount` and `code` are right; the public ranking's answer is the same before and after the group read
- [x] T077 [P] [US3] Write `G/server/data/groups/getGroupPage.test.ts` and `G/server/data/groups/readGroupBoardQuery.test.ts`: the page for a member through the player's account; `board` accepts `week`, `season`, `career` and falls back to `week`
- [x] T078 [P] [US3] Write `G/screens/groupScreen/groupScreen.test.tsx` and the component tests of `groupBoardTabs`, `groupBoardNote`, `groupBoardTable`, `groupMemberCell` and `inviteCard`: the title and the line "8 de 20 membros · dono: maria_blitz"; the three tabs "Semana", "Melhor temporada", "Carreira" as links with `aria-current` and the `?board=` addresses; the week note of `contracts/copy.md` (word for word) and the other two; the table caption "Membros do grupo" and its columns; each row's position, `RankingChange` label, username, team name or "Sem carreira ainda", points and the owner's "Dono" pill; the viewer's row has `aria-current="true"` and the highlight class; a member with 0 points shows 0; the invite card shows the code and the link with `groupInviteUrl` on the page's origin, each with "Copiar"; a non-owner sees no "Remover" and no "Trocar código"; tap targets at least 44 px
- [x] T079 [P] [US3] Write `W/app/play/groups/[groupId]/page.test.tsx`: `requireSessionPlayer(gamePaths.group(id))`, `?board=season` reaches the screen, the hub is published for an active career and `null` for a dismissed or fast-forwarding one

### Implementation for User Story 3

- [x] T080 [US3] Create `L/services/groups/loadGroupPage.ts` (membership first, then the group, the members, `readGroupPointBuckets` over the non-admin members, `readRankedUsers`, `buildGroupBoards`; `null` for no membership); T076 passes
- [x] T081 [US3] Create `G/server/data/groups/getGroupPage.ts` and `readGroupBoardQuery.ts`; T077 passes
- [x] T082 [P] [US3] Create `G/components/groups/groupBoardTabs/groupBoardTabs.tsx` and `G/components/groups/groupBoardNote/groupBoardNote.tsx` (the Portuguese notes, the week's countdown from `resetsAt` as `rankingNote` does), each with `types.ts`
- [x] T083 [P] [US3] Create `G/components/groups/groupMemberCell/groupMemberCell.tsx` and `G/components/groups/groupBoardTable/groupBoardTable.tsx` (reusing `RankingChange` and `TeamMark`), each with `types.ts`
- [x] T084 [US3] Create `G/components/groups/inviteCard/inviteCard.tsx`, `types.ts` (code and link `CopyField`s; the owner's controls arrive in US6)
- [x] T085 [US3] Create `G/screens/groupScreen/groupScreen.tsx`, `types.ts`; T078 passes
- [x] T086 [US3] Create `W/app/play/groups/[groupId]/page.tsx`; T079 passes
- [x] T087 [US3] Browser comparison, 1280 px and 360 px, dark and light (`quickstart.md` 3, steps 8 to 10): with two accounts' real games, both read the same rows on the three tabs, own row highlighted, a member with no career at the bottom with 0; compare with `GruposRanking*` through `GruposScreen.dc.html` `view="ranking"` (the `1fr 320px` split that stacks at 360 px, the table's column widths `36`, `64`/`44` and the cell padding `10px 12px`/`10px 8px`, the pill colours, the tab pills' `44 px` height, the table's horizontal scroll at 360 px); save a screenshot per size and theme; list every deviation and fix the gaps. Mid-build checkpoint: the owner looks at these screens before US4 to US7 are built _Orca QA on 2026-11-30, screenshots in scratchpad qa132._

**Checkpoint**: US1 to US3: create, join, read the ranking

---

## Phase 6: User Story 4 - Only members read the group (Priority: P1)

**Goal**: a non-member cannot read a group's ranking, members or code, through the game or through the database's public API.

**Independent Test**: the access test of T003 reads each table as `anon` and `authenticated`; a service test reads the group as a member, a non-member and a removed member.

### Tests for User Story 4 ⚠️

- [x] T088 [P] [US4] Write `L/services/groups/loadGroupPageAccess.test.ts`: a non-member, a removed member (membership deleted by SQL), an unknown id and a malformed id all get `null`, and the answers are strictly equal; the non-member's call reads no member, bucket or user row (counted with `D/testing/queryCounter.ts`: only the membership read)
- [x] T089 [P] [US4] Write `L/services/groups/groupPrivacy.test.ts` (FR-014, SC-005): members created with an email, a display name, a phone, a birth date, an avatar and a profile picture; the serialised results of `loadGroupPage` (as member and as owner), `listPlayerGroups` and `previewInvite` contain none of those values, no `@`, no `userId` key, and `memberId` only for the owner's view and never on the owner's own row
- [x] T090 [P] [US4] Write `G/server/data/groups/getGroupPageAccess.test.ts` and `G/screens/groupNotFoundScreen/groupNotFoundScreen.test.tsx`: the reader answers `null` identically for a non-member and an unknown group; the screen shows "Grupo não encontrado." and a link "Voltar para Grupos" to `gamePaths.groups`, no code and no member; and add to `W/app/play/groups/[groupId]/page.test.tsx` that a `null` page renders that screen with the career bar's hub, not the ranking
- [x] T091 [P] [US4] Write `W/lib/groups/groupsCode.test.ts` (as `seasonCardCode.test.ts`): no file under `W/app/play/groups`, `W/app/group`, `G/components/groups`, `G/screens/groupsScreen`, `G/screens/groupScreen`, `G/server/data/groups` and `G/server/actions/groups` holds a `'use cache'` directive, and none of `GroupPage`, `GroupRankingRow` or `GroupSummary` declares an `email`, `displayName`, `phone`, `avatar` or `userId` field

### Implementation for User Story 4

- [x] T092 [US4] Create `G/screens/groupNotFoundScreen/groupNotFoundScreen.tsx`, `types.ts` and render it in `W/app/play/groups/[groupId]/page.tsx` when `getGroupPage` answers `null` (a malformed id is not read at all); T090 passes
- [x] T093 [US4] Run T003's access test, T088, T089 and T091 and confirm green; if one fails, the fix is in the read that leaked, not in the test
- [x] T094 [US4] Browser comparison, 1280 px and 360 px, dark and light (`quickstart.md` 3, step 11): a second account that is not a member, and an account that was removed (after US6, repeat it), open `/play/groups/<id>`: "Grupo não encontrado." with the bar and "Voltar para Grupos"; compare with the "Membro removido, endereço antigo do grupo" card of `GruposErros*` (`view="errors"`); save a screenshot per size and theme _Orca QA on 2026-11-30, screenshots in scratchpad qa132._

**Checkpoint**: US4 holds at the database and the service; the screens never see another group

---

## Phase 7: User Story 5 - A friend opens the invite link (Priority: P2)

**Goal**: the owner copies the invite link; a visitor is sent to sign in or sign up and returns to the join; a signed-in player sees the group and joins in one tap.

**Independent Test**: open the landing with and without a session and check what shows, the UTM in the address and the `group_invite_opened` event.

### Tests for User Story 5 ⚠️

- [x] T095 [P] [US5] Write `L/services/groups/previewInvite.test.ts`: a right code returns the name and member count and writes nothing; a wrong or malformed code is `wrong_code` and writes an attempt row; 5 wrong previews lock the account and a right code then answers `locked` without a read of the group (counted); an already-joined group is `already_member` with its id; a rotated-out code is `wrong_code`
- [x] T096 [P] [US5] Write `G/server/data/groups/getInviteLanding.test.ts`: for no session the view is the visitor's and not one query reads `groups` (counted with `G/server/telemetry/queryCount`), whatever the code; a signed-in player gets `ready`, `already_member`, `wrong_code`, `locked` or `username_not_chosen`; a closed game for a player neither invited nor admin gives `closed`; the view holds no email
- [x] T097 [P] [US5] Write `W/app/group/layout.test.tsx` (as `W/app/card/layout.test.tsx`): `AccountOriginCapture` is mounted once and the children sit inside `PostHogProvider`
- [x] T098 [P] [US5] Write `W/app/group/[code]/page.test.tsx`: for a visitor with a real group's code the HTML holds "Você foi convidado para um grupo no Redzone Boss.", "Entrar" and "Criar conta", and not the group's name nor its member count, the same HTML as for a malformed code; "Entrar" is `loginWithReturnUrl(gamePaths.groupsJoin(code))` and "Criar conta" is the sign-up address with that `returnUrl`; for a malformed code both use `gamePaths.groupsJoin()`; for a signed-in player the name, "8 de 20 membros" and "Entrar no grupo"; the metadata is the fixed title with `robots` `index: false, follow: false` and no `alternates`; `W/app/sitemap.test.ts` keeps its exact list
- [x] T099 [P] [US5] Write the component tests of `W/components/groupInvitePage/`: `visitorInvite` (copy and links), `memberInvite` (the username line, "Entrar no grupo" calls `joinGroup` with `via: 'link'` and navigates to `gamePaths.group(id)`, a refusal shows its text, "Agora não" links to `gamePaths.groups`), `inviteNotice` (each case's text and action), `inviteOpenedEvent` (one `group_invite_opened` with `{ signed_in }` per view, not per render)
- [x] T100 [P] [US5] Write the sign-up return tests: in `G/screens/signupScreen/signupScreen.test.tsx` a `returnUrl` under `/play` reaches `OAuthButtons`, the "Sign in" link and `signUp`, and a `returnUrl` outside `/play` is dropped; in `G/lib/authSignUp.test.tsx` `signUp(email, password, returnUrl)` sets `emailRedirectTo` to `/play?returnUrl=...` and without it stays `/play`; in `G/screens/loginScreen/loginScreen.test.tsx` the "Sign up" link keeps a valid `returnUrl`; see them fail
- [x] T101 [P] [US5] Extend `W/lib/campaign/readAccountOrigin.test.ts` and `W/components/accountOriginCapture/accountOriginCapture.test.tsx` (the files stay, only cases are added): a group link's query gives `{ utmSource: 'group', utmMedium: 'invite', utmCampaign: <id> }`; with the switch off (as it ships) nothing is stored for it, and with it mocked on the three values are stored once

### Implementation for User Story 5

- [x] T102 [US5] Create `L/services/groups/previewInvite.ts` (the same account lock, lockout and wrong-code attempt as `joinGroup`, no member insert); T095 passes
- [x] T103 [US5] Create `G/server/data/groups/getInviteLanding.ts` (no read for no session; `mayPlay`; the username check before the preview); T096 passes
- [x] T104 [US5] Create `W/app/group/layout.tsx` (the `game-shell` wrapper with the brand fonts, `AccountOriginCapture`, `PostHogProvider`, `PostHogPageView`, `inviteHeader`, as `W/app/ranking/layout.tsx`); T097 passes
- [x] T105 [P] [US5] Create `W/components/groupInvitePage/components/inviteHeader/inviteHeader.tsx`, `visitorInvite/visitorInvite.tsx`, `inviteNotice/inviteNotice.tsx` and `inviteOpenedEvent/inviteOpenedEvent.tsx`, each with `types.ts`
- [x] T106 [US5] Create `W/components/groupInvitePage/components/memberInvite/memberInvite.tsx`, `types.ts` and `W/components/groupInvitePage/groupInvitePage.tsx`, `types.ts`; T099 passes
- [x] T107 [US5] Create `W/app/group/[code]/page.tsx` (the fixed metadata, the views of `contracts/routes.md`, a redirect to `/maintenance` for a closed game); T098 passes
- [x] T108 [US5] Thread `returnUrl` through sign-up: `G/screens/signupScreen/signupScreen.tsx` (read it, guard it with `isGameReturnUrl`, pass it to `OAuthButtons`, the "Sign in" link and `signUp`, and redirect to it when the session exists), `G/lib/auth.tsx` (`signUp(email, password, returnUrl?)` and its context type) and `G/screens/loginScreen/loginScreen.tsx` (the sign-up link); T100 passes and the login screen's existing tests stay green
- [x] T109 [US5] Browser comparison, 1280 px and 360 px, dark and light (`quickstart.md` 3, steps 12 to 15): the landing as a visitor (private window) and signed in; compare with `GruposConvite*` through `GruposScreen.dc.html` `view="invite"` (the public header of the wordmark and the address line, the two cards, `h1` sizes `26`/`22` on a phone); save screenshots; then follow the visitor's "Criar conta" and "Entrar" to the join page with the code filled in and join in one tap; list every deviation and fix the gaps _Orca QA on 2026-11-30, screenshots in scratchpad qa132._

**Checkpoint**: the invite link works end to end for a visitor and a signed-in player

---

## Phase 8: User Story 6 - The owner removes members and rotates the code (Priority: P2)

**Goal**: the owner removes a member, who leaves all three boards at once, and rotates the code, which stops the old code and link.

**Independent Test**: a service test removes a member and rotates the code, then reads the board and tries the old code.

### Tests for User Story 6 ⚠️

- [x] T110 [P] [US6] Write `L/services/groups/removeMember.test.ts`: the owner removes a member, who is off the three boards on the next `loadGroupPage` and the count drops; a member who is not the owner is `not_owner` and nothing changes; removing the owner's own id is `is_owner`; a target who is not in the group or a caller outside it is `not_found`; the removed account can join again with the code if there is room
- [x] T111 [P] [US6] Write `L/services/groups/rotateGroupCode.test.ts`: the owner gets a new valid code and the members stay; the old code answers `wrong_code` to `joinGroup` and `previewInvite`; a member who is not the owner is `not_owner` and the code is unchanged; a caller outside the group is `not_found`; a generator returning a taken code first and a fresh one second stores the fresh one
- [x] T112 [P] [US6] Write `G/server/actions/groups/removeGroupMember.test.ts` and `rotateGroupCode.test.ts`: ok data `{ memberCount }` and `{ code }`; each refusal with its code and text (`not_owner`, `is_owner`, `not_found`); no event is sent; signed-out and closed-game answers
- [x] T113 [P] [US6] Write the component tests of `confirmPanel`, `removeMemberAction` and `rotateCodeAction` and extend `groupBoardTable` and `groupScreen` tests: the owner's view shows "Remover" on every row but their own and "Trocar código" in the invite card, a member's view shows neither; "Remover" opens "Remover tiago_punt do grupo?" with its text, "Cancelar" and "Remover", focus moves into the dialog, Escape cancels, confirming calls the action once and the row disappears from the three tabs on the refreshed page; "Trocar código" opens its confirmation, confirming shows "Código trocado. O código antigo não vale mais." with the new code; a refusal shows its text

### Implementation for User Story 6

- [x] T114 [P] [US6] Create `L/services/groups/removeMember.ts` and `L/services/groups/rotateGroupCode.ts` (the group lock, then the rule; the generator is a parameter); T110 and T111 pass
- [x] T115 [US6] Create `G/server/actions/groups/removeGroupMember.ts` and `rotateGroupCode.ts` (`'use server'`, `{ allowDismissed: true, allowBusy: true }`); T112 passes
- [x] T116 [P] [US6] Create `G/components/groups/confirmPanel/confirmPanel.tsx`, `G/components/groups/removeMemberAction/removeMemberAction.tsx` and `G/components/groups/rotateCodeAction/rotateCodeAction.tsx`, each with `types.ts`
- [x] T117 [US6] Wire the owner's controls into `groupBoardTable.tsx`, `inviteCard.tsx` and `groupScreen.tsx` (nothing is rendered for a member); T113 passes
- [x] T118 [US6] Browser comparison, 1280 px and 360 px, dark and light (`quickstart.md` 3, steps 16 to 18): the owner's screen with "Remover", the removal confirmation under the table, "Trocar código", its confirmation and the success message; compare with `GruposDono*` through `GruposScreen.dc.html` `view="owner"` (the confirmation block's colours and padding `14px 16px`, the success block, the "Remover" button colour); remove a member and see them gone from all tabs and that member's old address answer "Grupo não encontrado."; rotate and see the old link fail; save screenshots; list every deviation and fix the gaps _Orca QA on 2026-11-30, screenshots in scratchpad qa132._

**Checkpoint**: the owner controls a leaked code

---

## Phase 9: User Story 7 - Leaving is free (Priority: P2)

**Goal**: a member leaves at any time and keeps their points and account; the owner's seat passes on; the last member leaving deletes the group.

**Independent Test**: a service test leaves as a member and as the owner and reads the group.

### Tests for User Story 7 ⚠️

- [x] T119 [P] [US7] Write `L/services/groups/leaveGroup.test.ts`: a member leaves and is off the three boards at once and out of their list; the owner leaving a group of 3 hands the seat to the member who joined first (`groupForTest`'s increasing `joined_at`) and `loadGroupPage` shows the new owner; the last member leaving deletes the group and its members (`groupDeleted: true`) and the code answers `wrong_code`; a caller outside the group is `not_member`; the leaver's points and account rows are untouched; the leaver can join again with the code
- [x] T120 [P] [US7] Write `G/server/actions/groups/leaveGroup.test.ts`: ok `{ groupDeleted }`; `not_found` for a non-member; it works for a player the game is closed to and for a fast-forwarding and a dismissed coach (`ungated`); no event is sent
- [x] T121 [P] [US7] Write `G/components/groups/leaveGroupAction/leaveGroupAction.test.tsx`: "Sair do grupo" opens the confirmation with its text, for the owner with the handover line, for the last member with a line that the group ends; confirming calls the action once and navigates to `gamePaths.groups`; Cancelar closes it; a refusal shows its text

### Implementation for User Story 7

- [x] T122 [US7] Create `L/services/groups/leaveGroup.ts` (the group lock, delete the membership, `nextOwner`, delete the group when empty); T119 passes
- [x] T123 [US7] Create `G/server/actions/groups/leaveGroup.ts` (`'use server'`, `{ allowDismissed: true, ungated: true }`); T120 passes
- [x] T124 [US7] Create `G/components/groups/leaveGroupAction/leaveGroupAction.tsx`, `types.ts` and render it in `groupScreen.tsx`; T121 passes
- [x] T125 [US7] Browser comparison, 1280 px and 360 px, dark and light (`quickstart.md` 3, steps 19 and 20): "Sair do grupo" on the ranking screen (compare with `GruposRanking*`, the red-toned outlined button of `btnLeave`) and its confirmation; leave as a member and see the list update; leave as the owner and see the new owner on the other account's screen; leave as the last member and see the group gone; save screenshots; list every deviation and fix the gaps _Orca QA on 2026-11-30, screenshots in scratchpad qa132._

**Checkpoint**: all seven stories work alone and together

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: the privacy draft, the revert check, the full suites, the quickstart in the browser and the scope check

- [x] T126 Write `W/components/privacyPolicy/privacySections.test.ts` (as `contracts/privacy.md` says): the policy tells that the username, the team and the points are shown to the members of the groups the player joins, that the email never is, and that the attempts keep the account and the time and not the code; see it fail
- [x] T127 Apply the draft of `contracts/privacy.md` to `W/components/privacyPolicy/privacySections.ts` and set `PRIVACY_UPDATED_AT`, in a commit of its own; mark it **PENDING OWNER APPROVAL** in the commit message and the pull request body (never in the source), and tell the owner the merge waits for the wording; T126 passes
- [x] T128 Measurement (constitution VI): confirm `catalogCoverage.test.ts`, `noRawCapture.test.ts` and `groupCharts.test.ts` pass, the three events are sent only through `captureServerEvent` and `trackEvent`, no event holds an email, a username or the group's name, and `existingDashboards.test.ts.snap` differs from `main` by the four charts only; after the merge `/finish-issue` runs `/sync-dashboards` (not run from a developer machine here)
- [x] T129 Revert check (`quickstart.md` 2): break each listed behaviour in the source, see the named test fail with the symptom, restore it and see it pass; record each failing test name in the pull request
- [x] T130 Run the full suites at the tip: `yarn workspace @endzone/shared run test`, `yarn workspace @endzone/database run test`, `yarn workspace @endzone/league run test`, `yarn workspace @endzone/tools run test`, `yarn workspace @endzone/website run test`, then `yarn typecheck`, `yarn lint`, `yarn lint:arch` and `yarn prettier --check .`; `yarn test` across all workspaces is the final gate (the pre-push hook runs it)
- [ ] T131 Migration gates: after rebasing on `origin/main`, the migration's timestamp is still newer than main's newest (rename with `git mv` and regenerate if not); `yarn db:generate` writes nothing; `yarn db:reset` applies the chain from zero; `yarn workspace @endzone/tools run db:check-migrations origin/main` passes; no existing migration is edited
- [x] T132 Run `quickstart.md` section 3 in the Orca browser against the local Supabase and record pass or fail with a screenshot per step (the per-story comparison screenshots count); section 4 (after the merge) is listed in the pull request; section 2 is T129 _Orca QA on 2026-11-30, screenshots in scratchpad qa132._
- [ ] T133 Scope check: `git diff --stat origin/main` touches nothing under `packages/engine`, `L/domains/ranking`, `L/services/ranking`, `W/app/ranking`, `W/app/sitemap.ts`, `W/app/robots.ts`, `W/proxy.ts`, `W/lib/campaign` or `W/components/accountOriginCapture` beyond the test cases of T101; every other hunk maps to an FR or a task of this file; no `.worklog`, `reviews/` or tooling file is committed; draft the pull request, titled `RED-132: Liga leve: grupo de amigos por código com ranking do grupo`, from `.github/PULL_REQUEST_TEMPLATE.md` (What changed, How it was tested, Migrations); do not push; after the owner pushes, `yarn ci:local` runs on the pushed head

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none
- **Foundational (Phase 2)**: after Setup; blocks every story. Within it, T003 to T005 (the migration and its access test) come first; T006 to T011 and T012 to T019 need T004's types only where they read the database (T012's database half needs T005); T020 to T028 need T005; T029 to T041 need only Setup
- **User Stories (Phase 3 to 9)**: all depend on Phase 2. In priority order US1, US2, US3, US4 (P1), then US5, US6, US7 (P2)
- **Polish (Phase 10)**: after the stories wanted

### User Story Dependencies

- **US1** needs only Phase 2 (the list's position uses `buildGroupBoards` from Phase 2)
- **US2** needs Phase 2; its browser step uses a code from US1 or `groupForTest`
- **US3** needs Phase 2; its tests arrange groups with `groupForTest`, so it does not need US1 or US2
- **US4** adds tests and the not-found screen over US3's read; its access test is Phase 2's T003
- **US5** needs Phase 2; the landing's join uses US2's action and the join page; the browser step needs US1 and US2
- **US6** needs US3's screen (it adds the owner's controls to it)
- **US7** needs US3's screen (it adds "Sair do grupo" to it)

### Within Each User Story

- Tests are written and seen failing before the code
- Pure rules and repositories before services, services before actions and readers, readers before screens, screens before pages, the browser comparison last
- A story is done when its tests pass and its browser comparison has no open gap

### Parallel Opportunities

- Phase 2: T006 to T011 (shared), T012 to T017 (pure rules) and T024 to T027 (repositories) are independent files; T029 to T041 run beside them
- Within a story, the `[P]` tests are different files; the components marked `[P]` are different folders

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1, then Phase 2 with the migration first
2. Phase 3 (US1), then **stop and validate**: create a group in the browser, read the row
3. US2 and US3 complete the experiment's core (create, join, rank); US4's checks close the privacy risk before anything is shown to another person

### Incremental Delivery

Each story ends with a checkpoint that can be shown: US1 (create and list), US2 (join), US3 (the ranking, the mid-build preview), US4 (nobody else reads it), US5 (the link), US6 (the owner), US7 (leave). Nothing ships until the owner approves the privacy wording (T127).

## Notes

- [P] tasks = different files, no dependency
- Verify each test fails before its code exists; the revert check (T129) proves it again at the end
- Commit after each task or logical group; never bypass `.husky/pre-push`
- A scope question is a question for the owner, not code (constitution I): stop and report it
