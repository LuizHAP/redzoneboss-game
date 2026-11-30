---
description: 'Task list for RED-141: ideas board with votes and status, inside the game'
---

# Tasks: Ideas Board with Votes and Status, Inside the Game

**Input**: Design documents from `specs/141-ideas-board/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing before
its code. The revert check in `quickstart.md` section 2 proves each one fails with the behaviour
removed.

**Organization**: grouped by user story in the spec's order (US1 to US3 and US5 are P1, US4 is P2).
The migration and its access test come first (Phase 2). Paths are from the repository root; `W/`
stands for `packages/website/`, `G/` for `packages/website/game/`, `A/` for `packages/website/admin/`,
`L/` for `packages/league/src/`, `S/` for `packages/shared/src/`, `D/` for `packages/database/src/`.
Test commands: `yarn workspace @endzone/<shared|database|league|tools> run test <path>` and
`yarn workspace @endzone/website run test <path>` (the `server` project for `G/server/**` and
`A/server/**`, `site` for `W/app` outside `play`, `W/lib` and `W/components`, `game` for the rest of
`G/`, `A/` outside `server`, and `W/app/play`). Server tests read `serverEventsForTest('<event>')`
(`@game/server/testing/testAnalytics`); browser tests mock `@/lib/analytics/trackEvent`; site-project
tests of client components start with `// @vitest-environment jsdom`. A league or server test arranges
accounts with `signUpForTest` and `adminForTest`, ideas and votes with `ideaForTest` and `votesForTest`
(T025), never with the services under test. Add no comment that narrates a task or cites an
FR or task ID; a comment is only for a non-obvious why. Never start the site's dev server. Do not
touch `packages/engine/**`, the simulation, `G/lib/career/careerPaths.ts`,
`G/components/career/careerBar/**`, `W/app/ranking/**`, `W/lib/campaign/**` or any existing
migration.

**Design source**: the boards are local and unpublished (`specs/141-ideas-board/artboards/`, plan.md
"Design source"). Every UI task builds from `IdeiasScreen.dc.html`'s (game) or `IdeiasAdmin.dc.html`'s
(admin) markup and values and the board's note in `canvas.additions.json`. The game boards could not
be rendered, so each story's browser comparison task reads those files, builds the screen, and checks
it in the Orca browser at **1280 px and 360 px**, in the dark and the light theme (the admin in its
one theme: a dark maroon sidebar with a light content area), with a screenshot of the build at each
size and theme kept for the pull request (not committed). `contracts/copy.md` is the text of every
string.

**Merge order with RED-132**: put each new line in a shared file where plan.md "Merge order with
RED-132" says. `requireSessionPlayer` and `allowBusy` are copied byte for byte from
`.worktrees/red-132`.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a working worktree and a green baseline

- [x] T001 In `.worktrees/red-141`, run `yarn install` and copy `.env` and `.env.development.local` from the main checkout; run `yarn db:start` if the local Supabase is not up; find the running dev server with `lsof -iTCP -sTCP:LISTEN` and `lsof -a -p <pid> -d cwd` and confirm it serves this worktree (if it does not, stop and tell the owner; never start it)
- [x] T002 Check whether PR #143 (RED-132) has merged: `git fetch origin && git log origin/main --oneline | grep RED-132`. If it has, rebase this branch on `origin/main` now, and skip T012 and T014 and their tests (main already has them, identical); if it has not, keep going and follow plan.md "Merge order with RED-132" at the end
- [x] T003 Run the baseline and record any failure that exists before a change: `yarn workspace @endzone/database run test src/schema`, `yarn workspace @endzone/tools run test src/db/rowLevelSecurity.test.ts`, `yarn workspace @endzone/website run test lib/analytics game/navigation game/server/actions/playerAction.test.ts admin game/components/gameShell`

**Checkpoint**: baseline known

---

## Phase 2: Foundational

**Purpose**: the constants and types, the migration and its access test, the session and action options the board needs, the copy, the measurement definitions and the pure rule and helpers that every story uses

**⚠️ CRITICAL**: no user story work begins before this phase is green

- [x] T004 [P] Create `S/constants/ideas.ts` with `IDEA_TITLE_MIN` (3), `IDEA_TITLE_MAX` (80), `IDEA_DESCRIPTION_MIN` (10), `IDEA_DESCRIPTION_MAX` (500), `IDEA_DECLINE_REASON_MAX` (200), `IDEAS_PER_WEEK` (3), `IDEAS_WINDOW_DAYS` (7), `IDEAS_BOARD_SIZE` (100), `IDEA_STATUSES` and `IDEA_MODERATIONS` (`data-model.md`)
- [x] T005 [P] Create `S/types/ideas.ts` with `IdeaStatus`, `IdeaModeration`, `BoardIdea`, `MyIdea`, `IdeaQuota`, `AdminIdea` and `IdeaRefusalCode` exactly as `data-model.md` lists them
- [x] T006 [P] Write `S/utils/ideaText.test.ts`: `cleanIdeaText` trims, turns `\r\n` into `\n`, removes a NUL and other C0 control characters but keeps the newline, keeps HTML and links untouched, and `ideaTextLength` counts an emoji as one character, the way Postgres's `char_length` does; see it fail
- [x] T007 Create `S/utils/ideaText.ts` with `cleanIdeaText(text): string` and `ideaTextLength(text): number`; T006 passes
- [x] T008 [P] Write `D/schema/ideas.test.ts` (model: `groups.test.ts` of RED-132 and `usersPolicy.test.ts`): for each of `ideas` and `idea_votes`, seed an approved idea and a vote, read the table as `anon` and as `authenticated` (also as the author) and see no row or a denied error, and try an insert, an update and a delete as each role and see them denied; a second insert of the same (idea, account) vote fails with the unique-violation code; `ideas_title_check` refuses 2 and 81 characters and an untrimmed title; `ideas_description_check` refuses 9 and 501; `ideas_decline_reason_check` refuses a declined idea with no reason, an approved one with a reason and a 201-character reason; `ideas_review_check` refuses an approved idea with no reviewer; the moderation and status checks refuse an unknown value; the two enumerations of the schema equal `IDEA_MODERATIONS` and `IDEA_STATUSES`; deleting an idea deletes its votes; see it fail (the tables do not exist)
- [x] T009 Create `D/schema/ideas.ts` with `ideas` and `ideaVotes` as `data-model.md` defines them (checks, the composite primary key, the two indexes of each table, `.enableRLS()` on both, no policy) and add `export * from './ideas';` to `D/schema/schema.ts` after `./gameInvites`
- [x] T010 Run `yarn db:generate` and commit the SQL file, `supabase/migrations/meta/<ts>_snapshot.json` and the `_journal.json` entry it writes; read the SQL and confirm it only creates the two tables, their checks, keys and indexes and enables RLS on both; run `yarn db:reset`; T008 and `yarn workspace @endzone/tools run test src/db/rowLevelSecurity.test.ts src/db/migrationFiles.test.ts` pass, and `yarn workspace @endzone/tools run db:check-migrations origin/main` passes
- [x] T011 [P] Write `G/server/session/requireSessionPlayer.test.ts` by copying RED-132's test of the same name from `.worktrees/red-132` (a visitor goes to the sign-in with the return address; an account that may not play goes to the maintenance page; no career, a dismissed career and a fast-forwarding career all pass); see it fail
- [x] T012 Add `requireSessionPlayer` to `G/server/session/requirePlayer.ts`, the text of RED-132's function with its comment, byte for byte; T011 passes
- [x] T013 [P] Add to `G/server/actions/playerAction.test.ts` RED-132's cases for `allowBusy` (a fast-forwarding coach passes with the option and gets `career_busy` without it; `game_closed` still answers with it); see them fail
- [x] T014 Add `allowBusy` to `PlayerActionOptions` in `G/server/actions/types.ts` and the condition `gated && options.allowBusy !== true && player.career?.fastForwarding === true` in `G/server/actions/playerAction.ts`, byte for byte as RED-132; T013 passes
- [x] T015 [P] Add to `G/navigation/gamePaths.test.ts`: `gamePaths.ideas` is `/play/ideas`, `ideasNew` `/play/ideas/new`, `ideasMine` `/play/ideas/mine`, all three satisfy `isGameReturnUrl`, and none is a career path (`isCareerPath`); see it fail
- [x] T016 Add `ideas`, `ideasNew` and `ideasMine` to `G/navigation/gamePaths.ts`, after `aboutWhatsNew`; T015 passes
- [x] T017 [P] Write `W/lib/ideas/ideaMessages.test.ts` and `W/lib/ideas/formatIdeaDate.test.ts`: every string of `contracts/copy.md` for the game screens and the refusals is exported with its exact text (the limit message built from `IDEAS_PER_WEEK`, `IDEAS_WINDOW_DAYS` and a date, "Você já enviou 3 ideias nos últimos 7 dias. Você poderá enviar outra em 01/12."; the vote refusal; the username notice; the sent confirmation); the four status labels; `formatIdeaDate` gives `DD/MM/AAAA` and `formatIdeaDay` `DD/MM` in `America/Sao_Paulo` (an instant at 01:30 UTC shows the previous day); see them fail
- [x] T018 Create `W/lib/ideas/ideaMessages.ts` (every string of `contracts/copy.md` for the game and the refusal builders) and `W/lib/ideas/formatIdeaDate.ts`; T017 passes
- [x] T019 Add the three events and the feature (`contracts/events.md`): `ideas_viewed` after `ranking_viewed` and `idea_submitted`, `idea_voted` before `card_generated` in `W/lib/analytics/eventProperties.ts`; the three entries in `eventCatalog.ts` beside `ranking_viewed` and before `card_generated`; `header.ideas_link` after `header.profile_link` in `featureCatalog.ts`; `catalogCoverage.test.ts` now fails because the events are on no chart (seen failing; T021 fixes it)
- [x] T020 [P] Write `W/lib/analytics/dashboards/ideaCharts.test.ts` (model: `agendaCharts.test.ts`): the four charts of `contracts/dashboard.md` with their keys, series (`idea_voted` filtered on `voted: true`), breakdowns (`voted`, `status`), displays, the 7-day funnel window with `{ voted: true }` on its second step, and their position right after the agenda's charts in `ENGAGEMENT_DASHBOARD`; see it fail
- [x] T021 Create `W/lib/analytics/dashboards/ideaCharts.ts` (`IDEA_CHARTS`) and add the import and `...IDEA_CHARTS` after `...AGENDA_CHARTS` in `engagementDashboard.ts`; update `__snapshots__/existingDashboards.test.ts.snap` on purpose (`yarn workspace @endzone/website run test lib/analytics/dashboards -u`) and check its diff is exactly the four chart insertions; T020, `catalogCoverage.test.ts` and `noRawCapture.test.ts` pass
- [x] T022 [P] Write `L/domains/ideas/nextIdeaSlot/nextIdeaSlot.test.ts`: two dates return `null`; three dates return the first plus 7 days; four dates return the second plus 7 days; the date is the oldest of the window, not the newest; see it fail
- [x] T023 Create `L/domains/ideas/nextIdeaSlot/nextIdeaSlot.ts` (`contracts/services.md`); T022 passes
- [x] T024 [P] Create `L/services/ideas/types.ts` with `SubmitIdeaResult`, `IdeaVoteResult` and the input types (`data-model.md`)
- [x] T025 [P] Create `L/testing/ideaForTest.ts` with `ideaForTest(db, overrides?)` (an approved `voting` idea of a freshly signed-up author by default) and `votesForTest(db, ideaId, count)` (`contracts/services.md`); the arrangement writes rows directly, never through the services under test

**Checkpoint**: the schema is applied and its access test is green; the shared options and addresses exist; the copy, the events and the charts are in place

---

## Phase 3: User Story 1 - Read the board and vote (Priority: P1) 🎯 MVP

**Goal**: a signed-in player opens `/play/ideas` from the account menu, reads the fixed notice and the approved ideas in the fixed order, votes and takes the vote back.

**Independent Test**: on a test database, seed approved ideas, read the page as a player, vote, undo and read again; a pending, declined, "Feito" or unknown idea refuses the vote.

### Tests for User Story 1 ⚠️

> Write these FIRST and see them fail before the code

- [x] T026 [P] [US1] Write `L/services/ideas/loadIdeasBoard.test.ts`: ideas with 5, 2 and 2 votes come in that order, the two with 2 ordered by oldest `created_at` then by `id` (explicit ids), and two reads of the same data give the same order; the count is the number of vote rows (a seeded vote row changes it with no other write); a pending, a declined and an approved-then-declined idea are absent; at most `IDEAS_BOARD_SIZE` ideas (seed 101); `voted` is true only for the viewer's own votes; an anonymous author has `author: null` and a shown name is the current `users.username` (renamed between two reads); the returned objects have exactly the keys of `BoardIdea`; see it fail
- [x] T027 [P] [US1] Write `L/services/ideas/castIdeaVote.test.ts`: a vote on an approved idea is `changed` with the count up by 1 and `voted: true`; the same vote again is `unchanged` with the same count; 100 `Promise.all` votes of one account leave exactly 1 row and the count equals the rows; votes of two accounts count 2; a vote on a pending, a declined, a "Feito" and an unknown idea is `unavailable` and stores nothing (the `idea_votes` row count is unchanged); a vote on an idea declined at once is refused or stored, never half (the guard is in the statement); see it fail
- [x] T028 [P] [US1] Write `L/services/ideas/withdrawIdeaVote.test.ts`: undoing removes the row, the count goes down by 1 and never below 0, `voted: false`; undoing twice is `unchanged`; undoing a vote of another account changes nothing; undoing on a "Feito", a declined or an unknown idea is `unavailable` and leaves the row; vote then undo then vote ends with one row; see it fail
- [x] T029 [P] [US1] Write `G/server/actions/ideas/setIdeaVote.test.ts` (server project): not signed in gives `not_signed_in`; a closed game gives `game_closed`; a fast-forwarding coach, a dismissed coach and an account with no career can vote; the data is `{ ideaId, voted, votes }`; a vote on a pending idea gives `not_allowed` with code `vote_unavailable` and "Esta ideia não está disponível para voto." and sends no event; `idea_voted` is sent with exactly `{ idea_id, voted: true, status: 'voting' }` after a vote, `voted: false` after an undo, `status: 'planned'` for a planned idea, and **not at all** for a repeated vote, a repeated undo or a refusal; a malformed id is `invalid_input`; see it fail
- [x] T030 [P] [US1] Write `G/server/data/ideas/getIdeasBoard.test.ts` (server project): the viewer's own votes are flagged and `votedCount` counts them; another account's votes are not; a pending idea of the viewer is absent; see it fail
- [x] T031 [P] [US1] Write `G/hooks/useIdeaVote/useIdeaVote.test.ts`: a toggle changes `voted` and `votes` by one at once and calls the action with the desired state; the answer's values replace the local ones; a refusal restores the previous state and sets the message; a toggle while pending does nothing (one call for two presses); see it fail
- [x] T032 [P] [US1] Write `G/components/ideas/voteButton/voteButton.test.tsx`: `aria-pressed` false then true, the label "Votar" then "Votado", the accessible name includes the count, a "Feito" idea shows "Encerrada", is `aria-disabled` and calls nothing, a refusal shows "Esta ideia não está disponível para voto." in a `role="alert"` and the button returns to "Votar", the target is at least 44 px (class check); see it fail
- [x] T033 [P] [US1] Write `G/screens/ideasScreen/ideasScreen.test.tsx` and the component tests (`ideaRow`, `ideaList`, `ideaNotice`, `ideaStatusBadge`, `emptyIdeas`, `ideaActions`): the notice "Votar não garante que a ideia será feita." shows above the list and has no close control; the rows keep the order given and show title, status label, description, "Anônimo" or the username and the date as `DD/MM/AAAA`; the "Enviar ideia" and "Minhas ideias" links point to `gamePaths.ideasNew` and `ideasMine`; no ideas shows "Ainda não há ideias. Envie a primeira." and the "Enviar ideia" link; a description with `<b>x</b>` and a link renders as text with no `b` element and no `a` element inside it, and keeps its line breaks; a 60-character word with no spaces has the `break-words` class; see it fail
- [x] T034 [P] [US1] Write `G/components/ideas/ideasViewTracker/ideasViewTracker.test.tsx` (mocked `trackEvent`): `ideas_viewed` is sent once with `{ idea_count, voted_count }` across re-renders; see it fail
- [x] T035 [P] [US1] Update `G/components/gameShell/components/gameHeader/components/accountMenu/accountMenu.test.tsx`: the menu has an "Ideias" item linking `/play/ideas`, after "What's new" and before "Sign Out", and a click sends `feature_used` with `header.ideas_link`; see it fail
- [x] T036 [P] [US1] Write `W/app/play/ideas/page.test.tsx`, `loading.test.tsx` and `error.test.tsx` (game project): a visitor is redirected to `/play/login?returnUrl=%2Fplay%2Fideas`; an account that may not play goes to `/maintenance`; an account with no career, a dismissed career and a fast-forwarding career all get the board; the page renders no career bar; the loading state has `role="status"` and "Carregando ideias…"; the error state has `role="alert"`, "Não foi possível carregar as ideias." and a "Tentar de novo" button that calls `reset`; `playScreens.test.ts` passes with `ideas` listed; see them fail

### Implementation for User Story 1

- [x] T037 [US1] Create `L/repositories/ideas/ideaVoteRows.ts`: `insertVoteIfOpen` (the guarded `insert ... select ... on conflict do nothing returning`), `deleteVoteIfOpen` (the guarded delete) and `readIdeaVoteState` (`research.md` R3)
- [x] T038 [P] [US1] Create `L/repositories/ideas/ideaBoardRows.ts`: `selectBoard(db, viewerId, limit)` with the count by rows, `voted` by `exists`, `author` by `case when show_username`, `order by votes desc, created_at asc, id asc`, no `ideas.user_id` and no other `users` column in the select list (`research.md` R4, R7)
- [x] T039 [US1] Create `L/services/ideas/castIdeaVote.ts`, `withdrawIdeaVote.ts` and `loadIdeasBoard.ts` (`contracts/services.md`); T026, T027 and T028 pass
- [x] T040 [US1] Create `G/server/actions/ideas/ideaRefusal.ts`, `types.ts` and `setIdeaVote.ts` (`contracts/actions.md`: `playerAction` with `allowDismissed` and `allowBusy` and `refreshes: false`, `idea_voted` only on `changed`); T029 passes
- [x] T041 [P] [US1] Create `G/server/data/ideas/getIdeasBoard.ts`; T030 passes
- [x] T042 [P] [US1] Create `G/hooks/useIdeaVote/useIdeaVote.ts`; T031 passes
- [x] T043 [P] [US1] Create `G/components/ideas/ideaNotice/`, `ideaStatusBadge/`, `ideaActions/` and `emptyIdeas/` (each folder with its main file and `types.ts` where it has props), building from the board's markup in `IdeiasScreen.dc.html`
- [x] T044 [US1] Create `G/components/ideas/voteButton/voteButton.tsx` over `useIdeaVote` (the 68 px button of the board, `aria-pressed`, "Votar" / "Votado" / "Encerrada", the refusal under the idea); T032 passes
- [x] T045 [US1] Create `G/components/ideas/ideaRow/` and `ideaList/` (title, `IdeaStatusBadge`, description with `whitespace-pre-line` and `break-words`, "autor · data")
- [x] T046 [P] [US1] Create `G/components/ideas/ideasViewTracker/ideasViewTracker.tsx`; T034 passes
- [x] T047 [US1] Create `G/screens/ideasScreen/ideasScreen.tsx` and `types.ts`; T033 passes
- [x] T048 [US1] Create `W/app/play/ideas/page.tsx` (`requireSessionPlayer(gamePaths.ideas)`, `getIdeasBoard`, `IdeasScreen`), `loading.tsx` and `error.tsx`, and add `'ideas'` to `W/lib/analytics/playScreens.ts` between `'help'` and `'job'`; T036 passes
- [x] T049 [US1] Add the "Ideias" item (`Lightbulb`, `gamePaths.ideas`, `feature_used` `header.ideas_link`) between "What's new" and "Sign Out" in `accountMenu.tsx`; T035 passes
- [ ] T050 [US1] **Mid-build checkpoint and browser comparison.** Seed ideas as `quickstart.md` 3 says, build against the boards `IdeiasMural*`, `IdeiasMenu*` and the board states of `IdeiasErros*` (loading, failed load, refused vote) in `IdeiasScreen.dc.html` and `IdeiasChrome.dc.html`: open `http://localhost:3000/play/ideas` in the Orca browser at 1280 and 360 px, dark and light, keep a screenshot of each next to the board's values, vote and undo, and list every deviation as intentional (cite the spec or plan line) or a gap to fix. **Stop and give the owner a preview** (screenshots beside the boards and the decisions to confirm: plan Q1 to Q6) before US2

**Checkpoint**: US1 works and is previewed

---

## Phase 4: User Story 2 - Send an idea (Priority: P1)

**Goal**: a player sends an idea with a title, a description and the choice of name; it waits for approval, shows nowhere until then, and at most 3 can be sent in a rolling 7 days.

**Independent Test**: submit on a test database, read the public board (absent), the author's own list (pending) and submit past the limit.

### Tests for User Story 2 ⚠️

- [x] T051 [P] [US2] Write `L/services/ideas/submitIdea.test.ts`: a valid idea is stored `pending`, status `voting`, `show_username` as sent, a trimmed title and description; it is absent from `loadIdeasBoard` and the vote on it is `unavailable`; the 3rd idea of 7 days is stored with `ideasThisWeek: 3`; the 4th is `refused` with `limit_reached`, `nextSlotAt` the oldest idea's date plus 7 days, and **nothing stored**; declined and approved ideas count toward the 3; an idea 7 days and 1 second old does not (`now` moved); two `Promise.all` submits at the 3rd slot store exactly one; another account is unaffected; a 2-character title and a 501-character description are refused by the database check (the service is not the only guard); see it fail
- [x] T052 [P] [US2] Write `L/services/ideas/readIdeaQuota.test.ts`: `used` and `nextSlotAt` for 0, 2 and 3 ideas, declined ideas counted, an old idea outside the window; see it fail
- [x] T053 [P] [US2] Write `G/server/actions/ideas/submitIdea.test.ts` (server project): the default choice stores `show_username` false and sends `idea_submitted` with exactly `{ anonymous: true, ideas_this_week: 1 }`, then 2, then 3; with the name shown `anonymous: false`; the 4th gives `not_allowed` code `limit_reached` with the message and the date, stores nothing and sends no event; an account with `usernameChosen` false asking to show the name gets `username_not_chosen` with "Escolha seu nome de usuário para aparecer com ele.", no row and no event, and the same account sends as "Anônimo" fine; a 2-character title, a 9-character description, a 501-character description and an empty one give `invalid_input` with the field's message, nothing stored and no event; HTML and a link are stored as typed; a closed game gives `game_closed`; a fast-forwarding coach and one with no career can send; see it fail
- [x] T054 [P] [US2] Write `G/server/data/ideas/getNewIdeaPage.test.ts` (server project): the quota, the username and `usernameChosen` of the session's account; see it fail
- [x] T055 [P] [US2] Write `G/components/ideas/ideaForm/ideaForm.test.tsx` (with `charCounter` and `authorChoice`): the counters read "80 restantes" then fewer and "N a mais" past the limit; a 2-character title and a 501-character description show the field errors of `contracts/copy.md` and call no action; "Anônimo" is selected by default; choosing the name shows `(username)` in its label; with `usernameChosen` false the notice "Escolha seu nome de usuário para aparecer com ele." and a link to `/play/username?returnUrl=%2Fplay%2Fideas%2Fnew` show and the submit with the name is refused while "Anônimo" works; a successful send shows "Ideia enviada. Ela aparece no mural depois de aprovada." and "Voltar ao mural"; a refusal shows its message and keeps the fields; at the limit the button is `aria-disabled` and sends nothing; the submit button is at least 44 px; see it fail
- [x] T056 [P] [US2] Write `G/screens/newIdeaScreen/newIdeaScreen.test.tsx` and `W/app/play/ideas/new/page.test.tsx`: the heading, the subtitle, the back link; a used-up quota shows the limit message with the date before any attempt; the page's gates are the board's (visitor, maintenance, no career, fast-forwarding); see them fail

### Implementation for User Story 2

- [x] T057 [US2] Create `L/repositories/ideas/ideaRows.ts`: `insertIdea`, `countIdeasSince`, `selectIdeaDatesSince` (`contracts/services.md`)
- [x] T058 [US2] Create `L/services/ideas/submitIdea.ts` (the transaction of `research.md` R5, `lockAccount` imported from `L/repositories/seasonCard/seasonCardRows.ts`) and `readIdeaQuota.ts`; T051 and T052 pass
- [x] T059 [US2] Create `G/server/actions/ideas/submitIdea.ts` (`contracts/actions.md`: the username check before the service, the limit refusal with `formatIdeaDay`, `idea_submitted` only after a stored idea); T053 passes
- [x] T060 [P] [US2] Create `G/server/data/ideas/getNewIdeaPage.ts`; T054 passes
- [x] T061 [US2] Create `G/components/ideas/ideaForm/ideaForm.tsx` with `components/charCounter/`, `components/authorChoice/` and `components/sentNotice/` and `G/components/ideas/ideaQuotaNotice/`, building from the board's markup in `IdeiasScreen.dc.html` (`view="send"`); T055 passes
- [x] T062 [US2] Create `G/screens/newIdeaScreen/newIdeaScreen.tsx`, `types.ts` and `W/app/play/ideas/new/page.tsx` (`requireSessionPlayer(gamePaths.ideasNew)`); T056 passes
- [ ] T063 [US2] **Browser comparison.** Against the boards `IdeiasEnviar*` and the send states of `IdeiasErros*` (weekly limit, username not chosen, refused submit): open `/play/ideas/new` at 1280 and 360 px, dark and light, with a screenshot of each; send three ideas and see the 4th refused with the date; sign up an account that has not chosen its username and see the notice; list every deviation as intentional or a gap to fix

**Checkpoint**: US2 works: an idea is sent, waits, and is limited

---

## Phase 5: User Story 3 - The admin moderates (Priority: P1)

**Goal**: an admin opens `/admin/ideas`, sees the pending ideas and approves, declines with a reason, edits the title or changes the status; nobody else can.

**Independent Test**: action tests as admin, as a player and as a visitor; a page test for the queue; a board read after each change.

### Tests for User Story 3 ⚠️

- [x] T064 [P] [US3] Write `A/server/ideas/ideaChanges.test.ts` (server project): approve moves `pending` and `declined` to `approved`, records `reviewed_by` and `reviewed_at` and clears the reason, and does nothing to an approved idea; decline moves `pending` and `approved` to `declined` with the reason and the reviewer, and does nothing to a declined idea; edit title works in any state; set status works only on an approved idea; each returns `ok: false` when its guard fails and changes no row; a decline keeps the votes (the `idea_votes` rows are unchanged); see it fail
- [x] T065 [P] [US3] Write `A/server/actions/ideaActions.test.ts` (model: `queueActions.test.ts`, `setFeatureFlag.test.ts`): for each of the four actions, as an admin it changes the row, as a signed-in player and as a visitor it answers `not_found` and changes nothing (also with an invalid input: the admin check comes first); a decline with an empty or blank reason answers `invalid_input` with "Escreva o motivo da recusa." and the idea stays pending; a 201-character reason and a 2-character or 81-character title are refused; a refusal (setting the status of a pending idea) answers `not_allowed` with its message; see it fail
- [x] T066 [P] [US3] Write `A/server/ideas/ideaModerationFlow.test.ts` (server project, the integration of the stories): submit as a player, the idea is absent from `getIdeasBoard` and its `ideas` row is stored `pending` for the author; the admin approves it, it shows on the board with status "Em votação", 0 votes and its submit date; a vote lands; `setIdeaStatus` to `planned`, an `editIdeaTitle` and a decline each show on the next board read (the new status, the new title, the idea gone); the votes stay stored while it is declined and the idea returns with them when approved again; see it fail
- [x] T067 [P] [US3] Write `A/server/data/listIdeas.test.ts` and `countPendingIdeas.test.ts` (server project): each filter lists only its moderation state, oldest first then by id; every row has the author's username, also for an anonymous idea, and **no email** (the serialised result has no `@` and no `email` key); the three counts; `votes` only for approved ideas; the pending count; see them fail
- [x] T068 [P] [US3] Write `A/lib/ideas/ideaFilters.test.ts`: `pending` is the default and the fallback for an unknown or repeated `filter`, `approved` and `declined` parse; see it fail
- [x] T069 [P] [US3] Update `A/components/adminSidebar/adminSidebar.test.tsx`: the "Ideias" link to `/admin/ideas` shows the pending count, is `aria-current` on `/admin/ideas` and not on the other pages, and the other items are unchanged; see it fail
- [x] T070 [P] [US3] Update `W/app/admin/adminPages.test.tsx`: `IdeasPage()` answers the not-found page to a non-admin and reads nothing; `AdminFrame` reads the pending count and passes it; an admin gets the screen with the filter parsed from the query; see it fail
- [x] T071 [P] [US3] Write `A/screens/ideasScreen/ideasScreen.test.tsx` and the component tests (`ideaFilterTabs`, `ideaCard`, `declineForm`, `editTitleForm`, `statusSelect`; game project): the three filter links with their counts and the current one marked; a pending row shows "Aprovar", "Recusar", "Editar título" and the author's username with "anônima no mural" or "mostra o nome no mural"; an approved row shows the status select and the votes; "Recusar" opens "Motivo da recusa" and an empty confirm shows "Escreva o motivo da recusa." and calls the action with no reason never succeeding; a successful action calls `refresh`; the empty states of the three filters; the buttons are at least 44 px tall on the phone class; no email anywhere in the markup; see it fail

### Implementation for User Story 3

- [x] T072 [US3] Create `A/server/ideas/ideaChanges.ts` (the four guarded updates of `research.md` R8); T064 passes
- [x] T073 [US3] Create `A/server/actions/approveIdea.ts`, `declineIdea.ts`, `editIdeaTitle.ts` and `setIdeaStatus.ts` (`adminAction`, `AdminRefusal`; `contracts/actions.md`); T065 and T066 pass
- [x] T074 [P] [US3] Create `A/server/data/listIdeas.ts` and `countPendingIdeas.ts`; T067 passes
- [x] T075 [P] [US3] Create `A/lib/ideas/ideaFilters.ts` and add `ideas: '/admin/ideas'` to `A/lib/adminPaths.ts`; T068 passes
- [x] T076 [US3] Add the "Ideias" item (`Lightbulb`, `ideaCount`) to `A/components/adminSidebar/adminSidebar.tsx` and `types.ts`, and read `countPendingIdeas` in `A/components/adminFrame/adminFrame.tsx`; T069 passes
- [x] T077 [US3] Create `A/screens/ideasScreen/ideasScreen.tsx`, `types.ts` and `components/ideaFilterTabs/`, `ideaCard/`, `declineForm/`, `editTitleForm/`, `statusSelect/` with the admin's own tokens (`bg-admin-*`, `border-admin-line`), building from `IdeiasAdmin.dc.html`; T071 passes
- [x] T078 [US3] Create `W/app/admin/ideas/page.tsx` (`requireAdmin`, the filter from `searchParams`, `listIdeas`, `IdeasScreen`); T070 passes
- [ ] T079 [US3] **Browser comparison.** Against the boards `IdeiasAdminLight` and `IdeiasAdminPhoneLight` (a dark maroon sidebar with a light content area, 1280 and 360 px, one theme): open `http://localhost:3000/admin/ideas` as the local admin, with a screenshot at each size; approve, decline with and without a reason, edit a title and set a status, and read the board in the other window; see the sidebar count follow; list every deviation as intentional or a gap to fix

**Checkpoint**: US3 works: the queue, the four changes and the sidebar count

---

## Phase 6: User Story 4 - Follow my own ideas (Priority: P2)

**Goal**: a player opens "Minhas ideias" and sees what they sent: waiting, declined with the reason, or on the board with its votes and status.

**Independent Test**: seed a pending, a declined and an approved idea of one account and of another, and read the page as the first.

### Tests for User Story 4 ⚠️

- [x] T080 [P] [US4] Write `L/services/ideas/loadMyIdeas.test.ts`: the three ideas in three states of the session account come newest first then by id with `declineReason`, `votes` (null unless approved) and `status`; another account's pending, declined and approved ideas are absent; no idea gives an empty list and a quota of 0; the quota counts declined ideas; see it fail
- [x] T081 [P] [US4] Write `G/server/data/ideas/getMyIdeas.test.ts` (server project): the reader takes no account id from its caller's input, only the verified player's; see it fail
- [x] T082 [P] [US4] Write `G/screens/myIdeasScreen/myIdeasScreen.test.tsx`, the `myIdeaRow` and `myIdeaList` tests and `W/app/play/ideas/mine/page.test.tsx`: "Aguardando aprovação", "Recusada: <motivo>" and "No mural" with the status and "N votos"; "Enviada em DD/MM/AAAA · como Anônimo" and "como <username>"; the subtitle "Só você vê esta página. 1 de 3 ideias nos últimos 7 dias."; no idea shows "Você ainda não enviou nenhuma ideia." and the "Enviar ideia" link; the page's gates are the board's; see them fail

### Implementation for User Story 4

- [x] T083 [US4] Create `L/repositories/ideas/ownIdeaRows.ts` and `L/services/ideas/loadMyIdeas.ts`; T080 passes
- [x] T084 [P] [US4] Create `G/server/data/ideas/getMyIdeas.ts`; T081 passes
- [x] T085 [US4] Create `G/components/ideas/myIdeaRow/`, `myIdeaList/`, `G/screens/myIdeasScreen/myIdeasScreen.tsx`, `types.ts` and `W/app/play/ideas/mine/page.tsx` (`requireSessionPlayer(gamePaths.ideasMine)`); T082 passes
- [ ] T086 [US4] **Browser comparison.** Against the boards `IdeiasMinhas*`: open `/play/ideas/mine` at 1280 and 360 px, dark and light, with a screenshot of each, with a pending, a declined (reason shown) and an approved idea; confirm the other account never sees them; list every deviation

**Checkpoint**: US4 works

---

## Phase 7: User Story 5 - Nothing personal leaves the page (Priority: P1)

**Goal**: the board shows the author as the public username or "Anônimo", as the author chose, and nothing else about them; nobody reads the tables through the data API.

**Independent Test**: the access test reads each table as `anon` and `authenticated`; a service test checks the response shape.

### Tests for User Story 5 ⚠️

- [x] T087 [P] [US5] Write `L/services/ideas/ideasPrivacy.test.ts` and a case in `G/server/data/ideas/getIdeasBoard.test.ts`: the JSON of the board of an anonymous idea contains neither the author's username nor the author's account id; the board of a named idea has the username and no email, display name, phone, birth date or avatar (seed all of them on the author and search the serialised result); `BoardIdea` objects have exactly the keys `id, title, description, status, createdAt, author, votes, voted`; no other account's id is in the response; `MyIdea` and `AdminIdea` hold no `email` key and no account id; see it fail
- [x] T088 [P] [US5] Write `W/lib/ideas/ideasCode.test.ts` (site project): a scan of the ideas' files (`G/**/ideas`, `L/**/ideas`, `A/**/ideas*`, `W/app/play/ideas`, `W/app/admin/ideas`) finds no `'use cache'`, no `unstable_cache`, no `dangerouslySetInnerHTML`, no `email` property in the ideas' response types, and no `userId` in `BoardIdea`; see it fail on a planted offender and pass on the code
- [x] T089 [P] [US5] Write `W/components/privacyPolicy/privacySectionsIdeas.test.ts` (as `contracts/privacy.md` says): the policy tells that an idea's text is shown to the game's players, that the username shows only if chosen, that the administration sees the username of an anonymous author, that the email is never shown, that the votes are stored with the account and that an idea waits for approval; see it fail

### Implementation for User Story 5

- [x] T090 [US5] Run T008, T087 and T088 against the finished code; fix any leak in a projection, never in a component; all pass
- [x] T091 [US5] Apply the draft of `contracts/privacy.md` to `W/components/privacyPolicy/privacySections.ts` (three lines, in the positions it names) and set `PRIVACY_UPDATED_AT`, in a commit of its own; mark it **PENDING OWNER APPROVAL** in the commit message and the pull request body (never in the source), and tell the owner the merge waits for the wording; T089 passes

**Checkpoint**: US5: the access test, the response shapes and the policy text are green

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: revert check, full suites, migration gates, the rebase on RED-132 and the quickstart in the browser

- [x] T092 Measurement (constitution VI): confirm `catalogCoverage.test.ts`, `noRawCapture.test.ts` and `ideaCharts.test.ts` pass, the events are sent only through `captureServerEvent` and `trackEvent`, no event holds an email, a username, a title or a description, and `existingDashboards.test.ts.snap` differs from `main` by the four charts only; after the merge `/finish-issue` runs `/sync-dashboards` (not run from a developer machine here)
- [x] T093 Revert check (`quickstart.md` 2): break each listed behaviour in the source, see the named test fail with the symptom, restore it and see it pass; record each failing test name in the pull request
- [x] T094 Run the full suites at the tip: `yarn workspace @endzone/shared run test`, `yarn workspace @endzone/database run test`, `yarn workspace @endzone/league run test`, `yarn workspace @endzone/tools run test`, `yarn workspace @endzone/website run test`, then `yarn typecheck`, `yarn lint`, `yarn lint:arch` and `yarn prettier --check .`; `yarn test` across all workspaces is the final gate (the pre-push hook runs it)
- [x] T095 Migration gates: after rebasing on `origin/main`, the migration's timestamp is newer than main's newest (and than RED-132's if it merged); `yarn db:generate` writes nothing; `yarn db:reset` applies the chain from zero; `yarn workspace @endzone/tools run db:check-migrations origin/main` passes; no existing migration is edited
- [ ] T096 Merge-order check with RED-132 (plan.md "Merge order with RED-132"): if PR #143 is on `origin/main`, rebase, drop this PR's copies of `requireSessionPlayer` and `allowBusy` and their tests, delete this PR's three migration files and run `yarn db:generate` again, take main's `existingDashboards.test.ts.snap` and run `vitest -u`, keep the later `PRIVACY_UPDATED_AT`, keep both chart imports in `engagementDashboard.ts`, then rerun T094 and T095; if it is not merged, run `git merge-tree --write-tree HEAD <RED-132 branch>` and confirm the only conflicts are the ones the plan lists
- [ ] T097 Run `quickstart.md` section 3 in the Orca browser against the local Supabase and record pass or fail with a screenshot per step (the per-story comparison screenshots count); section 4 (after the merge) is listed in the pull request; section 2 is T093
- [x] T098 Scope check: `git diff --stat origin/main` touches nothing under `packages/engine`, the simulation, `G/lib/career/careerPaths.ts`, `G/components/career/careerBar`, `W/app/ranking`, `W/lib/campaign` or any existing migration; every other hunk maps to an FR or a task of this file; no `.worklog`, `reviews/` or tooling file is committed
- [ ] T099 Draft the pull request, titled `RED-141: Mural de ideias com votação e status dentro do jogo`, from `.github/PULL_REQUEST_TEMPLATE.md` (What changed, How it was tested, Migrations; the privacy wording **PENDING OWNER APPROVAL**; the list of deviations from the boards; plan Q1 to Q10 with their defaults); do not push; after the owner pushes, `yarn ci:local` runs on the pushed head; before the merge, paste the verbatim RED-139 comment into the spec if it must be kept word for word (plan Q9)

**Checkpoint**: all suites green, the quickstart recorded, the pull request drafted

---

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none
- **Foundational (Phase 2)**: after Setup; blocks every story. Within it, the migration and its access test (T008 to T010) come first; the shared helpers, the session options, the addresses, the copy, the events and the charts are independent files after T004 and T005
- **User Stories (Phase 3 to 7)**: all depend on Phase 2. In the spec's order US1, US2, US3, then US4 (P2), then US5 (P1, mostly tests over the others; its database half is Phase 2's T008)
- **Polish (Phase 8)**: after the stories wanted

### User Story Dependencies

- **US1** needs only Phase 2
- **US2** needs Phase 2; its browser step needs US1's page for the link back
- **US3** needs Phase 2; its flow test (T066) reads US1's board reader, so write it after T041
- **US4** needs Phase 2; its page and screen are independent of US2 and US3
- **US5** needs the code of US1 to US4 to scan and read

### Within Each User Story

- Tests are written and seen failing before the code
- Repositories before services, services before actions and readers, readers before screens, screens before pages, the browser comparison last
- A story is done when its tests pass and its browser comparison has no open gap

### Parallel Opportunities

- Phase 2: the shared helpers, the copy, the session and busy options, the pure rule and the chart tests are different files
- Within a story, the `[P]` tests are different files; the `[P]` components are different folders

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1, then Phase 2 with the migration first
2. Phase 3 (US1), then **stop and validate**: open the board, vote and undo in the browser, and preview it to the owner (T050)
3. US2 and US3 make the board fill (send, approve); until US3, seed approved ideas with `ideaForTest` or SQL

### Incremental Delivery

Each story ends with a checkpoint that can be shown: US1 (the board and the vote, the mid-build preview), US2 (sending and the limit), US3 (the queue), US4 (own ideas), US5 (nothing personal leaves). Nothing ships until the owner approves the privacy wording (T091).

## Notes

- [P] tasks = different files, no dependency
- Verify each test fails before its code exists; the revert check (T093) proves it again at the end
- Commit after each task or logical group; never bypass `.husky/pre-push`
- A scope question is a question for the owner, not code (constitution I): stop and report it
