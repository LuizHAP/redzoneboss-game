# Research: Ideas Board with Votes and Status, Inside the Game

Each entry is a decision the plan rests on. R-numbers are quoted in `plan.md`, `data-model.md` and
`tasks.md`. Code read on 2026-11-30 on `origin/main` (`ddff87e0`) and, for RED-132, on its open branch
in `.worktrees/red-132`, read only.

## R1: The entry point is the account menu

- **Decision**: an "Ideias" item in `accountMenu.tsx`, between "What's new" and "Sign Out", with the
  `Lightbulb` icon, linking `gamePaths.ideas` and counting its click as `feature_used`
  `header.ideas_link`. The three pages are not in `careerPaths.ts`, so they show no career bar.
- **Rationale**: the owner's delegated answer of 2026-11-30 (spec, Clarifications). The menu is in the
  game header, which every `/play` page shows, so an account with no career reaches the board. A tab
  after RED-132's "Grupos" would hide the board from such an account and would edit `careerTabs.tsx`
  and `careerPaths.ts`, where RED-132 works. The menu's test file already asserts its items' order
  and the `feature_used` clicks, so the change is one item and one test.
- **Alternatives considered**: a career tab (rejected as above); a link on the Central (hides the
  board from an account with no career and ties it to RED-128's agenda); both (two entries to
  maintain for one page).

## R2: Two tables, and the primary key is the unique constraint

- **Decision**: `ideas` (id, user_id, title, description, show_username, moderation, status,
  decline_reason, reviewed_by, reviewed_at, created_at) and `idea_votes` (idea_id, user_id,
  created_at) with `primaryKey({ columns: [ideaId, userId] })`, plus an index on `user_id`. The
  primary key is a unique constraint on (idea, account) and its index starts with `idea_id`, so it
  also serves the count. Both tables call `.enableRLS()`. Checks in the database mirror the lengths
  and the enumerations (`data-model.md`).
- **Rationale**: FR-007 asks for the database itself to keep one vote per account per idea, and the
  CTO's review keeps the issue at two tables. RED-132's `group_members` uses the same composite
  primary key. A separate surrogate id on a vote adds nothing: nothing refers to a vote.
- **Alternatives considered**: a surrogate `id` plus a `uniqueIndex` on the pair (a second index and a
  column nobody reads); a stored `votes` counter on `ideas` (R4); a third table for the weekly limit
  (the rows are the count because an idea is never deleted, spec Assumptions).

## R3: A vote is one guarded insert, undoing is one guarded delete

- **Decision** (`L/repositories/ideas/ideaVoteRows.ts`):

  ```sql
  insert into idea_votes (idea_id, user_id)
  select id, $user from ideas
  where id = $idea and moderation = 'approved' and status <> 'done'
  on conflict do nothing
  returning idea_id
  ```

  A returned row means the vote changed. With no row, a second read of the idea
  (`readIdeaVoteState`: moderation, status, count, whether the viewer voted) tells the two cases
  apart: an eligible idea (approved, not "Feito") means the vote already existed, so the call is a
  no-op that still answers with the count and `voted: true`; anything else (unknown id, pending,
  declined, "Feito") is `unavailable` and the action refuses with "Esta ideia não está disponível
  para voto.". Undoing is:

  ```sql
  delete from idea_votes using ideas
  where idea_votes.idea_id = ideas.id and ideas.moderation = 'approved' and ideas.status <> 'done'
    and idea_votes.idea_id = $idea and idea_votes.user_id = $user
  returning idea_votes.idea_id
  ```

  with the same two-case reading. The service answers `{ status: 'changed' | 'unchanged', voted,
votes, ideaStatus }` or `{ status: 'unavailable' }`. The action sends `idea_voted` only for
  `changed` (FR-029, Measurement).

- **Rationale**: FR-008 asks for "one statement that inserts only when the idea is approved and its
  status is not Feito, and does nothing when the vote exists". The guard and the write are one
  statement, so a decline that lands between a check and an insert cannot leave a vote on a hidden
  idea (the edge case "voting at the moment an admin declines"). `on conflict do nothing` plus the
  primary key makes two requests of one account, from one tab or two, leave exactly one row (FR-010,
  scenario 3). Undoing on a "Feito" or hidden idea is refused too, since the spec closes voting on
  "Feito" and the vote of a hidden idea is not the player's to see.
- **Alternatives considered**: read the idea, then insert (a decline can land between the two);
  `select ... for update` on the idea (holds a row lock on the most-voted row for every vote); a
  trigger that checks the state (hidden logic, and drizzle-kit does not model triggers, so it would
  be a custom migration); throwing on a duplicate and catching the unique violation (a failed
  statement aborts a surrounding transaction and costs an exception).

## R4: The count is the rows, read with the list

- **Decision**: the board's query computes `(select count(*) from idea_votes v where v.idea_id =
i.id)` for each approved idea and orders by that count descending, then `i.created_at` ascending,
  then `i.id` ascending, `limit 100`. The viewer's vote is `exists (select 1 from idea_votes v where
v.idea_id = i.id and v.user_id = $viewer)`. A vote's answer re-reads the count from the rows. No
  column holds a counter.
- **Rationale**: FR-009 and the issue's criterion: "count or atomic update, never read and add in the
  application". Counting at read has no counter to drift, survives a decline and a re-approval with
  the votes intact (scenario 5), and needs no backfill. Ordering by a computed count needs the count
  of every approved idea, not only the first 100, which is a count over the primary key's index per
  idea: fine for a closed beta and listed in the plan's performance line. The fixed tie-break (votes,
  date, id) makes two reads of the same data return the same order (FR-002).
- **Alternatives considered**: a `votes` column updated with `votes = votes + 1` in the same
  transaction as the vote (atomic, but it is a second write on a hot row and can drift if a vote row
  is ever changed by hand; the issue allows it, the rows make it unnecessary); a materialised view
  (stale until refreshed, and the issue wants the change in under a minute with no job to run).
- **Revisit when**: the approved ideas pass a few thousand; then a counter column maintained in the
  vote statements' transaction is the next step, and the order by it gets an index.

## R5: The weekly limit runs under the account's row lock

- **Decision** (`L/services/ideas/submitIdea.ts`): one transaction. It calls `lockAccount(tx, userId)`
  (a `select ... for update` on the account's `users` row, the one `createSeasonCard` uses), then
  counts the account's ideas with `created_at > now - 7 days`, refuses with `{ status: 'refused',
reason: 'limit_reached', nextSlotAt }` when the count is 3 or more, and otherwise inserts and
  returns the count after this idea. `nextSlotAt` is `nextIdeaSlot(createdAts, now)`: the oldest idea
  of the window plus 7 days, a pure function with its own test. The refusal is a value, so nothing is
  thrown inside the transaction. `now` is a parameter, as in `createSeasonCard`, so a test moves the
  clock.
- **Rationale**: FR-013. The lock serialises one account's submissions, so two requests cannot both
  read "2 of 3" and both insert. Every idea counts whatever its moderation outcome (owner's answer),
  so the count is over `ideas` alone and a decline frees no slot. The window is rolling: an idea
  leaves the count 7 days after it was sent.
- **Alternatives considered**: a unique index or a counter table per account and week (a calendar
  week was not chosen, and a counter is a second write); a Postgres advisory lock (a new mechanism
  where a row lock is the pattern); counting in the application then inserting (the race the issue
  warns about).
- **Quota read**: `readIdeaQuota(db, userId, now)` returns `{ used, limit, nextSlotAt | null }` from
  the same two repository calls, for the form page (disable the button and show the limit message
  before the player types) and for the "1 de 3" line of "Minhas ideias" (Q3). It takes no lock; the
  submit is the authority.

## R6: RLS on, no policy, and an access test

- **Decision**: both tables are declared with `.enableRLS()` and no policy. The server's own database
  connection (`G/server/db/database.ts`, the `postgres` role) reaches them; the Supabase data API
  (`anon`, `authenticated`) sees no row and can write none. `D/schema/ideas.test.ts` seeds an approved
  idea and a vote and reads each table as `anon` and as `authenticated` (including the author), and
  tries an insert, an update and a delete, as RED-132's `groups.test.ts` does.
  `packages/tools/src/db/rowLevelSecurity.test.ts` already fails when any public table has RLS off.
- **Rationale**: FR-021 and the CTO's review ("RLS without an open read"). The issue's "read only what
  is approved, write only by the user and the admin" is enforced where the data is read and written,
  in the server functions: the board selects approved ideas, "Minhas ideias" filters by the session's
  account, the writes are keyed by the session's account or run behind `adminAction`. This is stricter
  than a policy `using (moderation = 'approved')`, which would also let any signed-in browser read the
  vote rows of everyone.
- **Alternatives considered**: an open read policy on approved ideas (leaks `user_id` and the vote
  rows to the data API, which the issue's privacy criterion forbids); policies for the author's own
  rows (the server already filters, and a second place that must stay in step).

## R7: What the board returns, and the author's name

- **Decision**: the board's row type is `BoardIdea { id, title, description, status, createdAt,
author: string | null, votes, voted }`. The query selects `case when i.show_username then
u.username end` as `author` through a join on `users`, and selects no other `users` column and no
  `ideas.user_id`. `null` renders as "Anônimo". The name is read when the board is read, so a changed
  username shows at once (spec edge case). `ideasPrivacy.test.ts` asserts the exact key set of each
  returned object and that a serialised board contains no `@`, no account id and, for an anonymous
  idea, not the author's username.
- **Rationale**: FR-003, FR-022, user story 5. A projection that never selects the id cannot leak it
  by a later edit of the component. The viewer's own flag is the only per-account fact on the board.
- **Alternatives considered**: returning the author's id and hiding it in the component (a serialised
  Server Component payload would still carry it); copying the username into `ideas` when it is sent
  (it would go stale and would store a second copy of a personal datum).
- **The admin's read** returns the author's username for every idea, anonymous included, and no email
  (FR-015, scenario 8), from its own function in `A/server/data/listIdeas.ts`.

## R8: Moderation is four guarded updates behind `adminAction`

- **Decision** (`A/server/ideas/ideaChanges.ts`, one function per change, each one `update ... where
... returning`):
  - approve: set `moderation = 'approved'`, `reviewed_by`, `reviewed_at = now()` and
    `decline_reason = null`, where `moderation in ('pending', 'declined')`;
  - decline: set `moderation = 'declined'`, `decline_reason`, `reviewed_by`, `reviewed_at`, where
    `moderation in ('pending', 'approved')`;
  - edit title: set `title`, where the idea exists (any state);
  - set status: set `status`, where `moderation = 'approved'`.
    An update that touches no row becomes `AdminRefusal('not_allowed', ...)`. The four actions in
    `A/server/actions/` are `adminAction(schema, change)` calls like `approveProspect.ts`, so the admin
    check comes first and a player or a visitor gets `not_found` with nothing changed (FR-016, SC-006).
    The decline reason is `z.string().trim().min(1).max(200)` with the message "Escreva o motivo da
    recusa.".
- **Rationale**: FR-016 and FR-017. Each rule is the `where` clause, so the transition is atomic and a
  stale page (two admins) is refused instead of overwriting. Re-approving clears the reason because
  the table's check says a reason exists exactly while the idea is declined (Q4). Editing the title in
  any state lets an admin fix a pending title before approving, which the board's pending row shows.
  The votes are never touched, so a decline hides them and a re-approval brings them back
  (scenario 5).
- **Alternatives considered**: a `moderationLog` table (a third table, ruled out); one `moderateIdea`
  action with a verb (one schema with branches, and a harder test per verb); deleting a declined idea
  (loses the reason and the author's list, and frees a slot).

## R9: No cache

- **Decision**: no `'use cache'` and no `unstable_cache` on any ideas read. Every page is dynamic
  (it reads the session cookie) and reads the database on each request. `ideasCode.test.ts` scans the
  ideas' files for `'use cache'`.
- **Rationale**: the page is behind a login and per viewer (own votes, own list), so a shared cache
  would have to hold only the anonymous part and be keyed apart; the issue allows up to a minute but
  does not require a cache, and FR-018 forbids a cache from holding the viewer's vote, "Minhas ideias"
  or a pending idea. Reading fresh makes "an admin's change shows on the next load" (SC-005) true by
  construction. The read is one indexed query (R4).
- **Alternatives considered**: a 60 second `'use cache'` of the ranked list with the viewer's votes
  read apart (two reads to merge, a stale order after a vote, and a second place to invalidate from
  the admin actions) — kept as the next step if the board's read ever shows in the function logs'
  query counts (`playerAction` logs `queries` per action).

## R10: `requireSessionPlayer` and `allowBusy`, as RED-132

- **Decision**: add to `G/server/session/requirePlayer.ts` the function RED-132 adds, with its
  comment; add `allowBusy` to `PlayerActionOptions` (`G/server/actions/types.ts`) and the condition
  `gated && options.allowBusy !== true && player.career?.fastForwarding === true` in `playerAction.ts`;
  copy RED-132's tests (`requireSessionPlayer.test.ts`, the `playerAction.test.ts` cases). The text
  is taken from `.worktrees/red-132` at its head (`09124ad6`), byte for byte, so the second PR to
  merge keeps main's copy and drops its own with no conflict of meaning (FR-028).
- **Rationale**: the board must open for an account with no career, a dismissed coach and a career an
  admin is fast-forwarding (FR-001, edge cases). `requirePlayer` redirects the last, `requireTeamPlayer`
  the first two. The actions pass `allowDismissed: true` and `allowBusy: true`; `game_closed` still
  answers, since neither option removes it.
- **Alternatives considered**: `ungated` (also drops the closed-game answer); a new option with a
  different name (two options for one idea once both PRs merge).

## R11: The migration and the rebase

- **Decision**: edit `D/schema/ideas.ts` and `D/schema/schema.ts`, run `yarn db:generate`, commit the
  SQL file and the `meta/` files, run `yarn db:reset` and `yarn workspace @endzone/tools run
db:check-migrations origin/main`. The migration only creates two tables, their checks, indexes and
  the `enable row level security` statements (FR-024). When RED-132 merges first, delete this PR's
  three migration files after the rebase and generate again.
- **Rationale**: `docs/DATABASE_MIGRATIONS.md`: "generate it again after updating the branch with
  main". drizzle-kit snapshots are cumulative, so a snapshot written before the other PR's tables
  would make the next `yarn db:generate` try to drop them, and CI's "Schema matches its migrations"
  check would fail. Two new tables with no change to an existing one is safe for the previous release
  running on the new schema.
- **Alternatives considered**: a hand-written SQL file (the schema and the snapshot must stay in step,
  which only the generator guarantees).

## R12: Analytics

- **Decision**: three events and one feature, each one entry in `eventProperties.ts` and
  `eventCatalog.ts` (the feature in `featureCatalog.ts`):
  `ideas_viewed { idea_count, voted_count }` (browser, `ideasViewTracker`, once per visit),
  `idea_submitted { anonymous, ideas_this_week }` and `idea_voted { idea_id, voted, status }` (server,
  `captureServerEvent` in the two game actions, only after a stored idea and only when a vote row
  changed). Four charts in `W/lib/analytics/dashboards/ideaCharts.ts`, spread into
  `ENGAGEMENT_DASHBOARD` (`contracts/events.md`, `contracts/dashboard.md`). No event carries an
  email, a username, a title or a description; `idea_id` is a uuid.
- **Rationale**: constitution VI and CLAUDE.md. Funnel and outcome events come from the server so a
  blocked browser cannot drop them; the view is the browser's, as `ranking_viewed` is.
  `catalogCoverage.test.ts` fails when an event is on no chart, so the charts and the events land in
  one task group. A chart file of its own keeps this PR's lines in the engagement dashboard to one
  import and one spread, away from RED-132's (as `groupCharts.ts` does for it).
- **Alternatives considered**: sending `idea_voted` from the browser (a blocked browser drops it);
  an event per moderation outcome (the spec reads outcomes by query from the table, as
  `126-weekly-queue` does).

## R13: Plain text, everywhere

- **Decision**: React renders the title and the description as text nodes, so markup and links are
  inert. A description keeps its line breaks with `whitespace-pre-line` and breaks long words with
  `break-words` (`overflow-wrap: anywhere` as the boards do). `cleanIdeaText` (shared) trims, turns
  `\r\n` into `\n` and removes C0 control characters other than the newline (Postgres refuses a NUL
  in text and a stray control character is never intended). The submit schema, the title edit and the
  database checks use the same trimmed length. No `dangerouslySetInnerHTML`, no link detection.
- **Rationale**: FR-005 and scenario 7 of user story 2. The text is rendered as typed, so an admin
  declines what is offensive; nothing is sanitised away silently except control characters.
- **Alternatives considered**: stripping tags on the way in (changes what the author sees in "Minhas
  ideias" and hides what the admin should judge); a markdown renderer (a link would become
  clickable).

## R14: Dates in `America/Sao_Paulo`

- **Decision**: `formatIdeaDate(iso)` returns `DD/MM/AAAA` and `formatIdeaDay(iso)` returns `DD/MM`,
  both with `Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', ... })`, the zone
  `admin/lib/formatAdminDate.ts` already uses. The limit message's "DD/MM" is `formatIdeaDay(nextSlotAt)`.
- **Rationale**: an explicit zone makes the server render and the browser agree (no hydration
  difference) and gives a Brazilian player the day they live in. The game's other labels use UTC for
  game dates, which are not a person's calendar day.
- **Alternatives considered**: UTC (a limit message that says tomorrow when it means tonight for a
  player in Brazil); the browser's zone (a hydration mismatch unless the date is client-only).

## R15: The vote button

- **Decision**: `voteButton` is a client component over `useIdeaVote({ ideaId, voted, votes })`. A
  press flips `voted` and moves `votes` by one at once, calls `setIdeaVote({ ideaId, voted })` with
  the **desired** state, replaces the local state with the answer's `voted` and `votes` on success,
  and on a refusal or a failure restores the previous state and shows the message under the idea
  (`role="alert"`). The button is disabled while a call runs, so a double click sends one request; a
  second tab is covered by the server (R3). The list does not reorder after a vote (spec edge case);
  the order is the page's last load. `aria-pressed` carries the state, the label reads "Votar",
  "Votado" or, on a "Feito" idea, "Encerrada" with `aria-disabled`, and the accessible name adds the
  count (Q5).
- **Rationale**: FR-006, FR-010, user story 1. Sending the desired state, not "toggle", makes a retry
  or a second tab idempotent. The optimistic change matches the board "Voto recusado" ("o botão volta
  ao estado sem voto").
- **Alternatives considered**: a server-rendered form with a redirect (a full reload per vote and a
  jumping list); a `useOptimistic` over a transition (it reverts on a refusal the same way, but the
  message state is simpler in a hook with a test).

## R16: The admin screen

- **Decision**: `app/admin/ideas/page.tsx` calls `requireAdmin()`, parses `?filter=` (`pending` by
  default, `approved`, `declined`) with `A/lib/ideas/ideaFilters.ts`, reads `listIdeas(db, filter)` and
  the three counts, and renders `IdeasScreen` (admin). The filters are links (tabs with the counts the
  board shows). Each row is a `ideaCard` with its buttons: "Aprovar" and "Recusar" (which opens the
  `declineForm` with "Motivo da recusa", a counter and "Confirmar recusa") and "Editar título" (the
  `editTitleForm`, "Salvar título"); an approved row also shows `statusSelect` ("Status no mural") and
  the votes. Forms are client components calling the actions and showing `AdminActionResult`'s
  message. The sidebar gains "Ideias" with `Lightbulb` and the pending count; `adminFrame.tsx` reads
  `countPendingIdeas(db)` and passes `ideaCount`, as `inviteCount`.
- **Rationale**: FR-015, FR-016, FR-019. The partners queue (`queueScreen`, `queueCard`) is the model of
  a row with actions; the filters as links keep the state in the URL and the page a Server Component.
- **Alternatives considered**: a client-side filter over all ideas (loads every row); a modal for the
  decline (the board draws it inline).

## R17: Loading and error states

- **Decision**: `app/play/ideas/loading.tsx` shows "Carregando ideias…" with the skeleton rows the
  board `IdeiasErros` draws; `app/play/ideas/error.tsx` is a client boundary with "Não foi possível
  carregar as ideias." and a "Tentar de novo" button calling `reset`. One pair covers the board, the
  form and "Minhas ideias". The admin page needs none (an admin read that throws shows Next's own
  error).
- **Rationale**: FR-006 and the board's states. A `Suspense` in the page would not catch a thrown
  read; the route boundary does.
- **Alternatives considered**: a per-page boundary (three copies of one text).

## R18: Test strategy and the single connection

- **Decision**: rules are tested through the services on PGlite built from the migrations; the actions
  and readers on the `server` project with `serverEventsForTest`; screens on jsdom with a mocked
  `trackEvent`. The concurrency cases (100 votes of one account on one idea, two submits at the third
  slot) use `Promise.all` and assert the stored rows. PGlite is one connection, so these prove the
  result under interleaved calls but cannot make two real connections block each other; the vote is
  safe by its single statement and the primary key, the limit by the lock, which `quickstart.md` 3
  checks by holding the lock from `psql`.
- **Rationale**: the same limit RED-132 records for its limits. A test that cannot fail proves
  nothing, so the revert check (`quickstart.md` 2) breaks each rule and watches its test fail.
- **Alternatives considered**: a second real Postgres in the test run (the project's tests need no
  Docker, a constitution-level convenience).

## R19: The username link

- **Decision**: the "Escolha seu nome de usuário para aparecer com ele." notice links to
  `loginWithReturnUrl(gamePaths.ideasNew, gamePaths.username)`, so the username page (which accepts
  `?returnUrl=` for an address under `/play`) sends the player back to the form after choosing. The
  action refuses `showUsername` for an account with `usernameChosen` false with the same message and
  the code `username_not_chosen`, before the lock and before any row (FR-014); the form disables the
  "Mostrar meu nome de usuário" choice's submit with the notice, while "Anônimo" still works.
- **Rationale**: FR-014 and the board "Nome de usuário ainda não escolhido". `UsernamePage` already
  validates `returnUrl` with `isGameReturnUrl`.
- **Alternatives considered**: the plain `gamePaths.username` (the player lands on the Central after
  choosing and has to find the form again).

## R20: "Minhas ideias" and the quota line

- **Decision**: `loadMyIdeas(db, userId, now)` reads the session account's ideas, newest first then
  id (Q6), with each approved idea's current votes by count (R4) and its status, and returns the
  quota (`readIdeaQuota`). A pending idea shows "Aguardando aprovação"; a declined one "Recusada:"
  followed by its reason; an approved one "No mural" with the status and "N votos". "Enviada em
  DD/MM/AAAA · como Anônimo" or "como <username>" is the board's meta line. The reader filters by
  `player.userId` only; no id comes from the browser.
- **Rationale**: FR-023, user story 4, the owner's delegated answer. The quota line is Q3.
- **Alternatives considered**: a page per idea (out of scope); a status filter (out of scope).
