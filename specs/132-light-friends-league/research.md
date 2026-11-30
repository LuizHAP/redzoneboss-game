# Research: Light League, Friends Group by Code with a Group Ranking

Read on `origin/main` `ddff87e0` in `.worktrees/red-132`, Next 16.4.6, React 19.2.3, Drizzle 0.45,
Zod 4.6.7, Vitest 3.2.7, `posthog-js` 1.320.0, Node 24. Every claim below names the file it comes
from. Paths: `W/` is `packages/website/`, `G/` is `packages/website/game/`, `L/` is
`packages/league/src/`, `S/` is `packages/shared/src/`, `D/` is `packages/database/src/`.

## R1. Members with 0 points: wrap `buildBoards`, do not change it

**Decision**: a new pure function `buildGroupBoards` in
`L/domains/groups/buildGroupBoards/buildGroupBoards.ts` calls the existing `buildBoards` with the
group's buckets and users, then appends every member the board left out, with 0 points. The public
ranking's code is not touched.

**Rationale**: `buildBoards` drops a coach with 0 points in `ordered()`
(`score.points > 0 && users.has(score.userId)`), which is right for the public page and wrong for a
group (FR-011). Adding a flag to `buildBoards` would put a group concern in the public ranking's
hot path and a second code path in its tests. The wrapper reads `Boards.everyone`, which already
holds every ranked row of each board (the 100-row cut is only on `boards`), keeps their positions,
change and tie-break as `buildBoards` computed them, and appends the rest: a member with 0 points,
or with no career, after the ranked ones and in username order, which is the tie-break's last key
(`ordered()` sorts equal points by `reachedAt`, which is `''` for no points, then by username).
Positions continue from the last ranked row. `change` is `0` for an appended row: it has no
earlier place to compare with, and "new" would say a member just joined. A test feeds the same
buckets to both functions and asserts the ranked prefix is identical.

**Alternatives considered**:

- An option on `buildBoards` (`includeEveryone`): rejected, it changes a shared function and its
  signature for a rule only one caller wants.
- Seeding every member with a 0-point bucket so `ordered()` keeps them: rejected, `ordered()`
  filters `points > 0`, so a 0 bucket is dropped anyway.
- Writing a second board builder: rejected, FR-010 says no scoring or board rule is calculated
  again.

## R2. The members' points: a new read next to `readPointBuckets`

**Decision**: `L/repositories/groups/groupPointBuckets.ts` exports
`readGroupPointBuckets(db, userIds)`: the same select as `readPointBuckets`
(`L/repositories/ranking/rankingRows.ts`) over `career_game_points`, grouped by user, season and
Monday-UTC week, restricted to `userIds`, with the admin exclusion kept and the
`users.show_in_ranking` filter left out. The week-start SQL expression, today a local constant in
`readPointBuckets`, moves to `L/repositories/ranking/weekStartSql.ts` and both reads import it.
`readRankedUsers` (names and teams: the active career's team, else the latest) is reused as it is.

**Rationale**: FR-012 says the group ranking ignores the public switch and keeps the admin
exclusion. `readPointBuckets` hard-codes both conditions in its `where`, so the group needs its
own read. Copying the 4-line week expression would let the two drift (a different week boundary
breaks "same points and rules"), so the expression is shared. The move changes one line in
`rankingRows.ts`; `ranking.test.ts` and `buildBoards.test.ts` guard it.
`loadRankingBoards`'s "constant number of reads, however many coaches" holds here too: one bucket
read, one name read, one career read, one team read, whatever the group's size.

**Alternatives considered**:

- A `scope` parameter on `readPointBuckets`: rejected, the public function would carry two
  behaviours behind a flag.
- Reading the public boards and filtering by member: rejected, they hold only the top 100 coaches
  who kept the switch on, so most members of a friends group would be missing.

## R3. Three tables, the code on the group row

**Decision**: `groups` (with `code` and `owner_id`), `group_members` and `group_join_attempts`
(`data-model.md`). Foreign keys to `users` are `on delete no action`, as every account foreign key
in the schema; `group_members.group_id` cascades from `groups`.

**Rationale**: the spec's Key Entities are a group, a membership and a join attempt. A code column
with a unique index is enough for "unique among groups" and for rotation (an overwrite). A separate
codes table would only be needed to keep old codes for a grace period, which FR-006 forbids ("stop
working at once"). The cascade lets `delete from groups` remove the members of a group whose last
member left, in one statement. `season_card_creations` (`D/schema/seasonCards.ts`) is the model for
an attempts table: one content-free row, an index on `(user_id, time)`, plus an index on the time
for the pruning.

The spec's "a group with no member left is deleted at once, with its attempts and codes" has less
to delete than it reads: a wrong code has no group, so an attempt row never belongs to one (it
belongs to the account, and is pruned after 7 days); the code is a column of the group row. The
cleanup deletes the group and, through the cascade, its members. Flagged in the plan's questions.

**Alternatives considered**:

- `on delete cascade` from `users` on the membership and attempt rows (as `admins` does): rejected
  for consistency with `season_cards` and the other account tables, and because `groups.owner_id`
  could not cascade anyway. The cost, a future account-removal tool having to remove group rows
  first, is a plan risk.
- A 20-slot and 3-slot `position` column with unique indexes, which would enforce both limits in
  the database without locks: rejected as more machinery than the `lockAccount` pattern the spec
  names, and harder to hand over on leave.

## R4. Concurrency: lock the account, then the group

**Decision**: every write that checks a limit runs in `db.transaction`, takes the account's row
lock first (`select id from users where id = ? for update`, the `lockAccount` of
`L/repositories/seasonCard/seasonCardRows.ts`, written again for groups in
`L/repositories/groups/lockGroupAccount.ts` so groups do not import season-card code), then the
group's row lock (`select ... from groups where code = ? for update`, which finds and locks in one
statement). Order is always account, then group, so two requests cannot deadlock.

- The 3-group limit holds because one account's joins and creations serialise on its own row.
- The 20-member limit holds because every join into a group serialises on its group row, and
  counts the members after taking it.
- Leave, removal and rotation take the group lock only (they change no account's count upward).

**Rationale**: this is the pattern `createSeasonCard` uses ("the account's row lock serialises its
creations ... two requests cannot both pass the limit"). Counting after the lock is what makes the
limit hold; counting before it, as a screen would, does not.

**What PGlite can and cannot prove**: PGlite is one connection, so `Promise.all` of 21 joins runs
them one after another and proves the count is read inside the transaction, not that two real
connections block each other. The lock statements are the guarantee on Postgres, and the plan
carries that as a residual risk with a manual check (`quickstart.md` 3, step 21) that holds a lock
from `psql` and sees a join wait.

**A refusal commits.** A wrong code must leave an attempt row, so the service returns a refusal as
a value and the transaction ends normally; throwing inside `db.transaction` would roll the attempt
back. A test asserts the attempt row exists after a wrong code.

**Alternatives considered**:

- Count then insert with no lock: the race the spec names in its edge cases.
- A trigger that raises over the limit: not safe under concurrency without the same lock, and it
  hides the rule in SQL the tests of the service do not reach.
- Serializable isolation with retries: heavier, and the repository has no retry machinery.

## R5. The attempt limit

**Decision** (`L/domains/groups/joinLockout/joinLockout.ts`, pure): the account is locked when it
has `JOIN_ATTEMPT_LIMIT` (5) attempt rows in the last `JOIN_ATTEMPT_WINDOW_MINUTES` (15). The
minutes left are `ceil((oldest of those rows + 15 minutes - now))`, at least 1. While locked,
nothing is recorded, so attempts cannot extend their own lock. Rows older than the window stop
counting but stay for 7 days (`JOIN_ATTEMPT_RETENTION_DAYS`), so the owner can read failed attempts
by query as the spec's Measurement says; the join and preview transactions delete the rows older
than that, for every account. A right code does not clear the rows (FR-009). Only a wrong or
malformed code counts: a full group, an already-a-member answer and the 3-group answer do not,
since each needs a right code.

**Rationale**: it is "5 wrong attempts in 15 minutes lock joining for 15 minutes" (FR-008) with
one query and no stored lock time: a lock lasts until the first of the five leaves the window, so
at most 15 minutes, and exactly 15 when the five fail together. The spec calls the values a
proposal, and the strict reading (lock 15 minutes from the fifth failure) would need a stored
`locked_until`, a second column the spec does not list. Flagged as a minor default in the plan.

**The landing's preview is behind the same limit.** The invite landing shows a signed-in player
the group's name and member count for a right code and "Código não encontrado." for a wrong one.
That is a code-guessing oracle that does not pass through the join form. The preview therefore
takes the same account lock, refuses a locked account, and records a wrong code as an attempt. A
right code costs nothing. An old, rotated link opened twice costs two attempts of five; that is
the price of closing the oracle, and a person who gets locked sees the lockout message with the
minutes.

A visitor with no session never causes a read of `groups` (FR-020), so there is no oracle there.

**Not built**: a total cap per hour across accounts (the spec's Assumptions: "if the owner wants
it"). With 31^8 (about 8.5 x 10^11) codes and 5 tries per 15 minutes (480 a day) per account, one
account would need about 5 million years to try them all, and a group's code is a single target
among every group, so the odds of a hit per try are the number of groups over 8.5 x 10^11. Many
fresh accounts are the residual risk, and a `/play` sign-up is the barrier. Proposed default: not
built.

**Alternatives considered**:

- A stored `locked_until` set by the fifth wrong code: exact to the letter of the spec, one more
  column and one more state to keep in step. Rejected as heavier for the same effect.
- Per-IP limits: the server has no memory between requests and no IP in the join path; the spec
  says per account.

## R6. The code

**Decision**: 8 characters from `GROUP_CODE_ALPHABET` (31 symbols), drawn with
`node:crypto`'s `randomInt(31)` per character (unbiased, unlike `byte % 31`), in
`L/domains/groups/groupCode/newGroupCode.ts`. Creation inserts with `on conflict (code) do
nothing returning` and draws again, up to 5 times, then fails with a 500 (a collision streak is
practically impossible at 31^8). A typed code is normalised by `S/utils/groupCode.ts`:
trimmed, upper-cased, dashes and spaces removed so a code pasted with a space still works, and
refused when it is not 8 characters of the alphabet. Rotation draws the same way and updates the
row under the group lock; the unique index is the last guard.

**Rationale**: `on conflict do nothing` keeps the transaction alive on a collision (a failed
unique insert would abort it in Postgres). The generator is a parameter of `createGroup` so a test
can force a collision.

**Alternatives considered**: a longer or hyphenated code ("ABCD-EFGH"): the spec fixes 8
characters; the artboards draw 8 in monospace.

## R7. Leaving, the owner's handover, removing

**Decision**: `leaveGroup` takes the group lock, reads the members, deletes the caller's row; if
none is left it deletes the group (the cascade removes nothing more); if the caller was the owner
it sets `owner_id` to the member who joined first (`joined_at`, then `user_id`, in
`L/domains/groups/nextOwner/nextOwner.ts`). `removeMember` requires the caller to be the owner,
refuses the owner's own id (leaving is the way out) and deletes the target's row. Both take effect
on the next read, since no board is cached (FR-013, SC-002).

**Rationale**: the handover rule is the spec's default, not the issue's, and is a pure function so
its tie-break is tested alone.

## R8. Server Actions: `playerAction` options and a session helper

**Decision**:

- Five actions in `G/server/actions/groups/` wrap the league services with `playerAction`
  (`G/server/actions/playerAction.ts`). A refusal is an `ActionRefusal` (`not_allowed` or
  `invalid_input`) carrying a `code` of `GroupRefusalCode` and the Portuguese message of
  `W/lib/groups/groupMessages.ts`, so the browser never depends on a thrown message
  (`playerAction.ts` comments: a thrown error loses its message in production).
- "Already a member" is not a refusal but an `ok` answer with `alreadyMember: true` and the group
  id, because the screen needs the id to offer "Abrir o grupo" and a failure carries no data.
- Groups work for a dismissed coach and during a fast-forward (the spec's edge cases: "the groups
  page does not need the career"). `playerAction` already has `allowDismissed`; the
  `career_busy` answer is under `gated` with no opt-out except `ungated`, which also lifts the
  `game_closed` answer, and the spec wants `game_closed` kept for join. A new option `allowBusy`
  skips only the busy answer. Create, join, remove and rotate use
  `{ allowDismissed: true, allowBusy: true }`; leave uses `{ allowDismissed: true, ungated: true }`
  ("leaving is free", an action on the player's own data, as deleting a season card is).
- `requirePlayer` redirects a fast-forwarding coach to `updating` and `requireTeamPlayer` redirects
  a coach with no career or a dismissed one. The groups pages use a new
  `requireSessionPlayer(returnUrl)` in `G/server/session/requirePlayer.ts`: a session and
  `mayPlay`, nothing about the career.

**Rationale**: the only existing helper that serves a career-less player is `requirePlayer`, and it
redirects during a fast-forward. Adding the option and the helper is the smallest change that
makes the spec's edge cases true; both are covered by tests and recorded in Complexity Tracking.

**Alternatives considered**: `ungated: true` on every group action, which would also let a
non-invited player join while the game is closed, against the spec; a separate action wrapper,
which would duplicate `playerAction`'s timing line, game gate and error mapping.

## R9. The landing: `/group/<code>`, outside `/play`

**Decision**: a public route `W/app/group/[code]/page.tsx` under `W/app/group/layout.tsx`, which is
`W/app/ranking/layout.tsx`'s shape: the `game-shell` wrapper with the brand fonts,
`AccountOriginCapture`, `PostHogProvider` with `PostHogPageView`, and a header of the wordmark. It
is not under `SiteShell` (the card page's shell) because `SiteShell` is dark only
(`[color-scheme:dark]`) and the landing's artboards exist in dark and light. The page is dynamic
(it reads the session), noindex in its metadata, and absent from `sitemap.ts`; `robots.ts` is not
changed, since a disallow would hide the page from nothing useful and the page tells a visitor
nothing about any group.

- No session: the page renders the visitor view and **does not read the `groups` table**. The
  title and metadata are generic, so a link preview shows nothing of the group.
- Session: `verifyPlayer()` (the same cached call `/play` uses; it also counts a first-seen new
  account once, which is the behaviour of every entry into the game), then `mayPlay`: a player the
  game is closed to is sent to `/maintenance`. An account with no chosen username sees the
  username message and a link to choose one, returning to the join. Otherwise `previewInvite`.
- Malformed code: the visitor view for a visitor; for a signed-in player the wrong-code message
  (and an attempt, R5).

**Why `verifyPlayer` on a public page**: the page needs the player's username for "seu nome de
usuário lpansarini ... aparece para o grupo" (the artboard) and their chosen-username flag. Reading
them with a second query would duplicate `verifyPlayer`.

## R10. Returning to the join after sign-in or sign-up

**Decision**: the return address is `/play/groups/join?code=<CODE>` (under `/play`, so
`isGameReturnUrl` accepts it). The visitor view's "Entrar" goes to
`loginWithReturnUrl(returnUrl)` and "Criar conta" to `/play/signup?returnUrl=...`.

What the code does today, and what changes:

- `/play/login` already reads `returnUrl` (`G/screens/loginScreen/loginScreen.tsx`) and
  `OAuthButtons` already takes a `returnUrl`; `/play` honours `returnUrl` and, for a provider
  account without a chosen username, passes it on to `/play/username?returnUrl=...`
  (`W/app/play/page.tsx`).
- `/play/signup` does **not**: `SignupScreen` passes `returnUrl={null}` to `OAuthButtons`, links
  back to the bare login, and `signUp` sets `emailRedirectTo` to `/play` with no query
  (`G/lib/auth.tsx`). A person who creates an account from the invite would lose the code.
- So the plan threads `returnUrl` through sign-up: `SignupScreen` reads it from the search
  params, passes it to `OAuthButtons`, keeps it on its "Sign in" link, and calls
  `signUp(email, password, returnUrl)`, which appends it to `emailRedirectTo` as
  `/play?returnUrl=...`; `LoginScreen`'s "Sign up" link keeps it too. This is needed for
  FR-020 and US5 scenario 2 and touches no other behaviour.
- Email accounts: the local Supabase has `enable_confirmations = false` (`supabase/config.toml`),
  so a sign-up logs straight in and `SignupScreen` redirects with the return address. The real
  project may confirm by email; then the person returns through the link in the email, which
  `emailRedirectTo` now carries. `supabase/config.toml` allows `/play/**` redirects, and whether
  a query string on `/play` itself is matched by the real project's allow list is not verifiable
  from here. If it is not, Supabase falls back to its site URL (`/play`), the person lands in the
  game, and the invite link still works when they open it again. Reported as a risk.

**Alternatives considered**: storing the code in `sessionStorage` or a cookie across the sign-up:
new storage the privacy text would have to mention, and `returnUrl` is the repository's existing
mechanism.

## R11. The invite link, the UTM and `ACCOUNT_ORIGIN_ENABLED = false`

**Decision**: the link is `<origin>/group/<CODE>?utm_source=group&utm_medium=invite&utm_campaign=<groupId>`,
built by `groupInviteUrl` in `W/lib/groups/groupLinks.ts` on the address the member is on (as
`useSeasonCardShare` does), so a local copy opens the local landing. `utm_campaign` is the group's
random uuid (36 characters; `cleanUtm` in `W/lib/campaign/readCampaign.ts` accepts up to 100).

**What the UTM does while `ACCOUNT_ORIGIN_ENABLED` is `false`** (`W/lib/campaign/accountOriginSwitch.ts`):

- `AccountOriginCapture` (`W/components/accountOriginCapture/accountOriginCapture.tsx`) returns
  before it reads anything: no `sessionStorage`, no cookie. The group layout mounts it anyway
  (FR-019), so the day the founder turns the switch on, the landing starts keeping the first
  visit's `utm_source`, `utm_medium`, `utm_campaign` and referrer domain with no change here.
- Nothing is stored on the account: `users.signup_utm_*` stay null and `account_created` carries
  no origin properties for an account that came from a group link.
- The UTM still reaches PostHog through its own first-visit properties: `PostHogProvider` is in
  the group layout and `posthog-js` records `$initial_utm_source`, `$initial_utm_medium`,
  `$initial_utm_campaign` and `$initial_referring_domain` on the person and keeps them when the
  game identifies the account (the assumption spec `130-retention-funnel-events` records and its
  plan verified for `posthog-js` 1.320.0). So with the switch off, "how many new accounts came
  from `utm_source=group`" is answered from PostHog's person properties, not from the database.
  That cannot be checked locally (no PostHog key); it is a post-merge check in `quickstart.md` 4.
- `group_invite_opened` carries no UTM property by design (spec Measurement): the opener's
  first-visit properties and the page view hold them.

A test asserts the layout mounts `AccountOriginCapture` once and that a group link's UTM values,
read by `readAccountOrigin`, are `group`, `invite` and the id; the switch itself is not touched.

## R12. The privacy text

**Decision**: the wording is drafted in `contracts/privacy.md`, marked **PENDING OWNER
APPROVAL**, and applied to `W/components/privacyPolicy/privacySections.ts` in its own commit so
the owner reads the exact diff. FR-026 says the wording is the founder's to approve before the
merge; the draft lands in the branch for that approval, not on `main` without it. If the owner
changes the words, only that commit changes. `PRIVACY_UPDATED_AT` is set to the approval date.
A test (`privacySections.test.ts`) asserts the policy tells that the username, team and points
are shown to the members of the player's groups, that the email never is, and lists the attempts
rows; it fails without the draft.

The marker lives here, in the plan and in the pull request body, never as a comment in the source.

## R13. Caching and indexing

**Decision**: no group file uses `'use cache'`; every group page and reader reads the session, so
`cacheComponents: true` (`W/next.config.ts`) treats them as dynamic, and no response carries a
code for another account (FR-016). A scan test (`groupsCode.test.ts`) fails if a `'use cache'`
directive appears under the group folders. The landing is noindex through its metadata and, like
`/ranking`, not in the sitemap (`sitemap.test.ts` keeps its exact list).

## R14. Entry point: the career bar

**Decision**: `CareerTabs` (`G/components/career/careerBar/components/careerTabs/careerTabs.tsx`)
gets a last tab `{ to: gamePaths.groups, label: 'Grupos' }`, after Renewals and Draft when they
show, matching the board's "no fim da barra (depois de Market)". `careerPaths.ts` lists exact
paths and a prefix rule for player pages; `/play/groups/new`, `/play/groups/join` and
`/play/groups/<id>` need a prefix rule of the same shape so the bar shows on them. `isUnder` in
`CareerTabs` already marks the tab active for the child routes. `PLAY_SCREENS`
(`W/lib/analytics/playScreens.ts`) lists every folder under `app/play`, and its test fails on a new
one, so `'groups'` is added with the page.

The bar renders only for a player with a selected franchise (`CareerBar`'s
`!selectedFranchise` return), so a player with no career sees the pages without the bar and
reaches them by the invite or by address; that matches the edge case of a person who joins
before choosing a team.

## R15. The group list's own position

**Decision**: `listPlayerGroups` reads the account's memberships, then every member of those
groups (at most 60), then one `readGroupPointBuckets` over the union, one `readRankedUsers`, and
runs `buildGroupBoards` per group on that group's slice, keeping the week board's position of the
viewer. The count of reads does not grow with the number of groups.

## R16. A removed member, an unknown group, a non-member

**Decision**: `loadGroupPage` returns `null` for all three, and the page renders the screen's own
"Grupo não encontrado." view (the artboard's "Membro removido" state) with a link back to Grupos.
It does not call `notFound()`: under `cacheComponents` a streamed page sends its 200 before
`notFound()` runs (spec `133` found this and added a proxy rewrite), and a rewrite would need the
proxy to read the membership for every request. The page is behind a session and noindex, so the
status code matters to no crawler; what FR-016 needs is that a non-member and an unknown id get the
same answer, which a test compares byte for byte. A malformed id gets the same view.

## R17. Loading, error and empty states

**Decision**: `W/app/play/groups/loading.tsx` (a skeleton) and `error.tsx` (a client boundary with
"Tentar de novo") cover the segment; each screen has its empty state (the list's "Você ainda não
está em nenhum grupo."). The repository has no `loading.tsx` or `error.tsx` today (its pages use
`Suspense` inside the page), so these are the Next file conventions and the first of their kind
here; the alternative, a `Suspense` in each page, would not catch a thrown read. Copy for both is
in `contracts/copy.md`, proposed.

## R18. Copy and language

**Decision**: every player-facing string is Portuguese and lives in `W/lib/groups/groupMessages.ts`
(the refusals, so the action and the landing agree) or in the component that shows it (labels).
The spec's FR-023 strings are used word for word; the strings the artboards add are used as drawn
(`contracts/copy.md` lists the source of each); the few the artboards lack are proposed there.
`RankingChange` and `RankingCoach` are reused (`RankingChange` labels "New", "▲ 2", "–", the
artboard's), `RankingCoach` is not (it draws nothing for a member with no team, and the artboard
draws "Sem carreira ainda").

## R19. Design source: the boards are local and unpublished

**Decision**: the 28 boards and 2 component boards are in `specs/132-light-friends-league/artboards/`
(`project/Grupos*.dc.html`, `project/GruposChrome.dc.html`, `project/GruposScreen.dc.html`,
`canvas.additions.json`, `project/canvas.json`). They could not be rendered, and the Design canvas
"Redzone Boss Admin" could not be opened with this account, so they are not published there. Each
board is a thin wrapper that imports `GruposScreen` with a `view` (`list`, `create`, `join`,
`ranking`, `owner`, `invite`, `errors`), a theme and a `phone` flag; `GruposScreen.dc.html` holds
the markup, the spacing, the sizes and the dark and light colour values, and `canvas.additions.json`
holds each board's note. Every UI task compares against those files: the browser comparison reads
`GruposScreen.dc.html`'s values and the board's note and checks the built screen against them
at 1280 and 360 px, in both themes.

## R20. What does not change

No file of `packages/engine`, the live or instant simulation, `gamePoints` or any scoring rule.
No existing table. `loadRankingBoards`, `buildBoards`, `readPointBuckets`'s behaviour and the
public `/ranking` page are unchanged (the weekly expression moves to a shared file, R2).
`deleteCareers` and the admin restart keep leaving groups alone.

## R21. Admin accounts

**Decision**: an admin account can create and join a group and counts as a member (the limits, the
count and the member list in `memberCount`), but its points are not read and its row is not listed,
because FR-012 says the exclusion of admins from every ranking stays and the spec's edge case says
they are "not shown in a group either". The board's note says nothing about it. Consequence for
testing: the local account is an admin after `yarn db:reset`, so the manual check uses two
non-admin accounts (`quickstart.md` 3). Proposed default; the alternative, refusing admins at
create and join, is one line in each service if the owner prefers it.

## R22. The copy button

**Decision**: a small `useCopyToClipboard` hook (`G/hooks/useCopyToClipboard/useCopyToClipboard.ts`)
and a `CopyField` component, new, because `useSeasonCardShare` is bound to the season card's
events and URL. The button reads "Copiar", then "Copiado" for a moment (the artboard's two states);
when the clipboard refuses, the field's text is selected so the person can copy it by hand.
