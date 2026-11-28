# Research: This Week's Agenda on the Central

Read on 2026-11-28 in the worktree `.worktrees/red-140` (branch
`lpansarini/red-140-pauta-da-semana-lista-do-que-exige`, base `81a11366` plus the spec commit
`7009bf5e`). Versions in use: Next 16.4.6 with `cacheComponents: true`, React 19.2.3, TypeScript
5.9.3, Vitest 3.2.7, Drizzle 0.45.4.

The design source is the published "Redzone Boss Admin" canvas, page "Carreira": boards "Central ·
pauta da semana (RED-140)" (`CentralAgendaWeek`), "…, celular" (`CentralAgendaWeekPhone`, 360 × 640,
light), "Central · pauta vazia" (`CentralAgendaEmpty`, `CentralAgendaEmptyPhone`) and "Central ·
primeira partida" (`CentralAgendaFirst`), built from the components `CentralAgenda`,
`CentralAgendaWeekCard` and `CentralAgendaScreen`.

The spec named three points as not grounded (the "finished a game" read, the back button and the
fit at 360 × 640). R5, R7 and R9 settle them.

---

## R1. Where the agenda is built

**Decision**: A new folder `packages/website/game/server/data/hub/agenda/` holds the agenda. A pure
builder (`buildAgenda.ts`) runs an ordered list of item rules over the snapshot. A server-only
reader (`readAgenda.ts`) decides whether item 0 is possible, asks the database only when it is,
and calls the builder. `getHub` calls `readAgenda` after `loadHubSnapshot` and returns the
snapshot with its agenda.

**Rationale**:

- FR-003 asks for one server function inside `getHub`, from the data that read already loads plus
  one read for item 0. `getHub` is `server-only` and already holds the player (`userId`), which item
  0 needs and `loadHubSnapshot` does not receive.
- `hubSnapshotService.ts` is 192 lines, over the 150-line service limit. Nothing is added to it.
- The rows' copy is written today with website helpers (`slotLabel`, `STATUS_LABELS`, `signed`,
  `marketAddress`, `gamePaths`) and typed with `FeatureName` from `lib/analytics`. The league
  package cannot import any of them. In the website's server folder the rules reuse them unchanged,
  which keeps FR-002's "as today" text byte for byte.
- All of those helpers are plain functions with no `'use client'`, so the server can import them.

**Alternatives considered**:

- Build the agenda in `packages/league` inside `loadHubSnapshot`: grows a file already over the
  limit, needs the account id threaded through every caller, and would duplicate the copy helpers.
  Rejected.
- Add `agenda` to the shared `HubSnapshot` type: the shared type would carry website-only
  destinations and feature names as plain strings. Rejected.
- A separate `getCentral` read used only by the dashboard page: departs from FR-003's "inside
  getHub" for no gain. Rejected.

## R2. The agenda's shape and how a new type plugs in

**Decision**: The agenda is `{ items, pendingCount }`. `items` is at most five `AgendaItem`s in
urgency order and `pendingCount` is the number pending before the cut. Every item has `type`,
`title`, `reason`, `tone` (`urgent` or `normal`) and `cta`, and one of two kinds: `link` (with `to`
and `feature`, the `feature_used` name or `null`) or `press` (with the `PressView`). The builder
walks a fixed array of rules (`agendaRules.ts`), keeps each non-null item, counts them and cuts to
five. The card renders by `kind` only and never reads `type`, except to send it in the events.

**Rationale**:

- FR-004 wants a fixed order and the same output for the same input: an array walked in order
  with no sort, no clock and no randomness gives exactly that.
- FR-011 and US5: a new link type is one new rule in the array plus its value in the
  `AgendaItemType` union that the events use. The card does not change.
- FR-008 lists type, title, reason, destination and tone, with the question added to the press
  item. `cta` is the link's label, which the strip already had per row and the artboards show
  (Play, Answer, Market, Roster, Job).

**Alternatives considered**:

- A priority number per item and a sort: two items with the same number need a tie rule, and the
  order lives in many places. Rejected.
- A switch on `type` in the card: every new type would change the card, against FR-011. Rejected.

## R3. Replacing `buildDecisionRows` and the "Your decisions" strip

**Decision**: The six row builders move from `game/lib/career/decisionRows/buildDecisionRows.ts` to
the server rules with the same text, tone and links: press, trades, renewals and job in
`decisionItems.ts`, draft and roster cut in `draftItems.ts`. Only the field names change (`detail`
becomes `reason`, `bad`/`mid` become `urgent`/`normal`), and the press CTA follows the artboard
("Answer" instead of "Answer here"). Then `buildDecisionRows` and its test, `DecisionsStrip` and its
two row components are deleted. `HqLink` stays: `noGamesView` and `hqBlock` use it.

**Rationale**: FR-001 forbids showing both; FR-002 keeps every row; FR-003 forbids choosing items
in the browser. The old test (`buildDecisionRows.test.ts`) is ported to the server rules so the
existing copy stays covered.

**Alternatives considered**: keep `buildDecisionRows` and call it from the server. Its folder sits
under `game/lib`, so a browser import could come back unnoticed, and its order is RED-128's, which
FR-004 changes. Rejected.

## R4. The game of the week and item 0

**Decision**: One rule, `weekGameItem`, decides both. The coach's game is playable now when
`weekCard.state` is `gameDay` or `inProgress`, `weekCard.game` is not null, and the draft is `null`
or `complete`. When it is not playable, the rule returns nothing, so neither item shows. When it is,
the rule returns `first_game` if the account never finished a game, otherwise `game`. Copy:

| Case                 | Title                                                                        | Reason                                                      | CTA       |
| -------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------- | --------- |
| `first_game`         | "Play your first game"                                                       | as `game`                                                   | as `game` |
| `game`, regular week | "Week N game"                                                                | "Lions at Lambeau Field, 1:00 PM" (opponent, stadium, time) | Play      |
| `game`, playoffs     | "Wild Card game", "Divisional game", "Conference Championship", "Super Bowl" | as above                                                    | Play      |
| in progress (either) | as above                                                                     | "In progress · Q3 8:12" (`liveLabel`)                       | Resume    |

With no stadium on the game, the reason is "Lions, 1:00 PM". The opponent is the team's `name`,
which is the city in the demo league, so the site's HQ print shows no real nickname. Both types link
to `gamePaths.game(gameId)`, the same address the week card's Play and Resume open. Tone: urgent.

**Rationale**: FR-005 and FR-006, the clarification on the draft (`draftClosedGuard` refuses week 1
while the draft is open), and the artboards' "Week 1 game · Lions at Lambeau Field, 1:00 PM · Play".
The playoff titles are new: `ROUND_NAMES` reads "Wild Card round", and the spec's example is "Wild
Card game". The final game keeps the name the week card uses.

**Alternatives considered**: two separate rules for `first_game` and `game` with a guard between
them. That splits one decision in two places and makes FR-006 depend on order. Rejected.

## R5. "Finished a game" across the account's careers (FR-007)

**Decision**: A league read `hasFinishedCareerGame(db, userId)` in
`packages/league/src/services/career/hasFinishedCareerGame.ts` answers one `exists` query:

```sql
select exists (
  select 1
  from games g
  join seasons s on s.id = g.season_id
  join careers c on c.id = s.career_id
  where c.user_id = $userId
    and g.status = 'completed'
    and (
      c.team_id in (g.home_team_id, g.away_team_id)
      or exists (
        select 1 from career_season_goals q
        where q.career_id = c.id and q.season_id = s.id
          and q.team_id in (g.home_team_id, g.away_team_id)
      )
    )
)
```

Every career counts, ended ones too. A game counts when one of its sides is a team the career
coached in that season: the career's current team, or any team with a `career_season_goals` row
for that career and season. `readAgenda` runs the query only when it can matter: the week's game is
playable (R4) and `snapshot.results` is empty. A non-empty `results` already proves a completed game
of the coach's team this season.

**Rationale**:

- `careers.team_id` changes on `acceptJobOffer`. `career_season_goals` keeps one row per stint:
  `loadJobStanding` writes it through `ensureSeasonGoal` on every hub read, and `acceptJobOffer`
  writes it for the new team. A coach fired and hired elsewhere therefore keeps the old team's games
  (spec edge case).
- A league season with no career (`career_id` null) and the other accounts' careers never join.
  The AI's games between two other teams in the coach's season never match.
- Every way a game ends sets `games.status = 'completed'`: by snap (`playSnap`), "simulate the rest"
  (`finishGame`) and instant simulation (`simulateGame`, also used when the week advances). FR-007
  names all three.
- Accounts that finished a game before this change have completed games and are recognized with no
  backfill and no migration.
- Cost: the read joins `careers` (a few rows per account) to `seasons` and to `games` through the
  `games_season_round_idx` index (leading `season_id`): one indexed `exists`, stopped at the first
  row. It runs on every career page that reads the hub (`getHub`), not only the Central, for as long
  as the week's game is playable and the season has no result: in practice from the start of a
  season until its first game is finished, which for a new account is the whole of week 1. Once the
  season has a result it no longer runs. (Corrected after review; the earlier text said "once per
  season".)

Known edge: the current team in an earlier season. A coach who moved from A to B also matches B's
games from before the move. Moving needs a dismissal, which needs games played, so this only
touches accounts that already finished one. Not a false positive in practice.

Consequence to confirm with the owner: "Restart from zero", "Change Team" and "Reset Season"
delete every career of the account (`deleteCareers`), so item 0 comes back after them. The tools'
own dialog says "You will start over as a brand-new account", and FR-007 reads saved games, so
the plan keeps this.

**Alternatives considered**:

- `career_job_standings` (one row per coach game, with its team): written only when the week
  closes (`recordWeekJob` in `advanceSeasonWeek`) and empty before its migration
  (`20261110175623_career_job_security`), so accounts with older games would see item 0 again.
  Rejected.
- `game_finished` from PostHog: analytics are not read back, and instant simulation does not send
  it. Rejected.
- RED-129's planned `users.guided_game`: a different fact ("trail done"), on an unmerged branch.
  The spec excludes it. Rejected.
- A new `users.first_game_finished_at` column: a migration and a write on every way a game ends,
  for a fact the saved games already hold. Rejected.

## R6. How the agenda reaches the card

**Decision**: `getHub` returns `HubRead` (`HubSnapshot & { agenda: Agenda }`, declared in
`game/server/data/hub/types.ts`). Every career page keeps passing it to `CareerHub` as today. The
dashboard page also passes `hub?.agenda ?? null` and a fresh `readId` (R7) to `DashboardScreen`,
which hands them to `HqPage` and on to `HqContent`. The career context (`CareerProvider`,
`useCareer`) stays typed as `HubSnapshot`.

**Rationale**: only the Central shows the agenda. Typing the provider with the agenda would change
the career bar, the provider and every test that publishes a snapshot, for data they never read.
The agenda and the snapshot come from the same server read of the same page, so they always
describe the same week.

**Alternatives considered**: putting the agenda in the career context, which changes about ten
files and tests outside the Central for no behavior. Rejected.

## R7. The browser's back button shows a cached Central (FR-013)

**Finding**: yes, it can. With `cacheComponents: true`, Next 16.4.6 keeps the last three segments
at each level of the route tree mounted inside a hidden React `<Activity>`
(`next/dist/client/components/bfcache-state-manager.js`: `MAX_BF_CACHE_ENTRIES =
process.env.__NEXT_CACHE_COMPONENTS ? 3 : 1`; `layout-router.js` wraps each kept tree in
`<Activity mode="hidden">`). Going back to the Central brings its old tree, with its old props and
the old server payload, into view. The page is not read again, and the effects of the restored tree
run again (React re-mounts effects when an Activity is shown). `staleTimes` does not apply to
back and forward navigation. Link and career-bar navigations do read the page again: the page is
dynamic, and the new payload gives new props.

**Decision**: every render of the dashboard page creates a read id (`crypto.randomUUID()`, after
the session and hub reads, so `cacheComponents` allows it) and passes it down. A small module
registry (`game/hooks/useFreshCentral/shownReads.ts`) records the read ids the Central has shown. A
hook `useFreshCentral(readId)` in `HqPage`:

- when the read id was shown before (the Central came back from history or from a hidden Activity),
  returns `restored: true` and calls `router.refresh()` once;
- otherwise marks the read id shown, after a macrotask. React's StrictMode re-runs a fresh effect
  at once, and that re-run must not count as a return.

While `restored` is true, `HqPage` renders `HqSkeleton` instead of the stale Central. The refresh
brings a new read id, and the fresh Central replaces the skeleton. The agenda's `agenda_shown`
tracker also skips a restored read id (R10), so no stale count is sent. No full page reload is used.

**Rationale**: the read id says whether what is on screen came from a new server read, whatever
Next did to restore it (a hidden Activity in this version, the router cache in another). A link
navigation brings a new id and costs nothing more. A restored Central costs one refresh, the same
read a link would make.

**Alternatives considered**:

- `staleTimes` in `next.config.ts`: does not cover back and forward. Rejected.
- `router.refresh()` on every screen that resolves an item: the trades and renewals screens do it
  today, but the live game and the draft do not, and a new type would need it again. Rejected.
- A `popstate` listener: does not see an Activity shown again, and needs a flag shared across
  routes. Rejected.
- Comparing a server timestamp with the browser's clock: clock skew and an arbitrary threshold.
  Rejected.
- Turning `cacheComponents` off: a site-wide change outside this spec. Rejected.

Verification: `useFreshCentral.test.ts` (unit, with the mocked router) and the quickstart's
back-button scenario in the Orca browser.

## R8. Answering the press conference in place (FR-012)

**Decision**: the card keeps RED-128's behavior. `answerPress` returns the answered view, the press
row switches to "Press conference answered · Its effect is on the Job page" with Hide and Show, and
the counter stops counting it at once. The answered row stays even if a later read of the agenda
no longer has the press item, until the coach leaves the Central (the card's state is dropped on
unmount). There is no refresh after an answer.

**Rationale**: the strip's tests already prove this (`decisionsStrip.test.tsx`, "keeps the answered
press row but stops counting it" and "the refreshed snapshot after an answer"). They are ported to
the card.

**Alternatives considered**: `router.refresh()` after the answer, to bring a sixth hidden item up
at once. It costs a full hub read and would send `agenda_shown` again unless the tracker filtered
it. The spec accepts that hidden items come up on the next read. Rejected.

## R9. Five items with no scroll at 360 × 640 and 1280 × 720 (FR-010)

**Finding** (measured from the code and the artboards):

| Part                         | Phone 360 × 640                 | Desktop 1280 × 720       |
| ---------------------------- | ------------------------------- | ------------------------ |
| Game header (`h-14`, sticky) | 56                              | 56                       |
| Career bar                   | about 100 (two rows below `sm`) | 56 (`sm:min-h-14`)       |
| `.page-content` top padding  | 16 (`p-4`)                      | 32 (`md:p-8`)            |
| Card heading row             | about 45                        | about 45                 |
| Five rows                    | 5 × 52 = 260                    | 5 × 52 = 260             |
| Total                        | about 477 (163 to spare)        | about 449 (271 to spare) |

**Decision**: follow the `CentralAgenda` artboard. On a phone, each row is at least 52 px with the
title and the reason on two lines, each cut with an ellipsis. From `sm` up, the title and the reason
share one line, cut with an ellipsis; the row stays at least 52 px, because the 44 px CTA and the row
padding already make it that tall (the board's 46 px desktop row is not reachable with a 44 px
target). The CTA keeps `min-h-11` (44 px)
on a phone (FR-009). The agenda moves to the top of the left column and of the phone's single
column (`order-1`), above the week card (`order-2`).

**Rationale**: the budget leaves room for a one-line banner above the Central. jsdom cannot
measure layout, so the automated tests check the order of the blocks and the row classes. The fit
itself is checked by eye at both sizes in the quickstart.

**Alternatives considered**: a Playwright test at 360 × 640. The e2e suite only covers sign-in and
the entry today and needs a seeded career and a running server, which is too heavy for one check.
Rejected for this spec.

## R10. The two events (FR-017, FR-018)

**Decision**: both are browser events sent through `trackEvent`. Only the browser knows the card
was seen or tapped.

- `agenda_shown` comes from a hook in the card (`useAgendaShown`). Its effect runs on the read id
  and the week and reads the latest agenda through a ref. It sends when the card mounts with a read
  id not yet sent (a visit), and when the week changes while the card stays mounted. A new read of
  the same week while the card stays mounted sends nothing. It dedupes on what it saw and sent: a
  module set of every read id the effect has seen (sent or skipped), and the week this card last
  sent, which a mount-only effect clears in its cleanup. Next hides the Central in an Activity
  between visits, and the hide runs that cleanup, so a link or career-bar return with a new read of
  the same week sends again (the card instance survives the hide; found in the second review). With
  the week cleared, a read id already seen sends nothing. It does not use the Central's shown-reads registry (R7), whose mark lands one macrotask later and can
  precede the card's mount (the snapshot reaches the card one commit after the page), which dropped
  the first view and the week advance (found in review). A Central restored by the back button
  brings back a read id already sent, so nothing is sent; the fresh card after the refresh sends. Properties: `item_count`,
  `pending_count`, `top_item` (type or `null`), `first_game` (whether a `first_game` item is
  listed), `week` (the season's current week).
- `agenda_item_opened` is sent on a link row's click and on the press row's first open while it is
  unanswered. Properties: `item` (type), `position` (1 to 5), `item_count`. Both count the pending
  rows, as the pill does: a press answered in place is left out, so after an answer the rows below
  it move up one place and `item_count` drops by one.
- The five link rows that exist today keep their `feature_used` (`central.trade_proposals`,
  `central.renewals`, `central.draft`, `central.roster_cut`, `central.job`). `game` and
  `first_game` carry `feature: null` and send none. The press row sends no `feature_used` on open;
  `PressBlock` keeps sending `feature_used: press_conference` on an answer, and
  `PressViewTracker` keeps `press_question_viewed`, as today.
- `AgendaItemType` is declared in `lib/analytics/eventProperties.ts`, beside `MarketTab`, which
  the game code already imports from there. It is the "event value" FR-011 mentions.

**Alternatives considered**: sending `agenda_shown` from the server in `getHub`. The server reads
the hub for every career page and cannot tell whether the card was seen. Rejected.

## R11. Charts on "Redzone · Engajamento" (FR-019)

**Decision**: the four charts of the spec's Measurement section go in a new file
`lib/analytics/dashboards/agendaCharts.ts` (`AGENDA_CHARTS`), spread into
`ENGAGEMENT_DASHBOARD.charts` right after "Cliques da Central por destino":

| Key                        | Name                                         | Query                                                                                                                   |
| -------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `agenda_seen_and_followed` | Pauta da semana vista e seguida              | trends, per day: `agenda_shown` (dau, "Viram") and `agenda_item_opened` (dau, "Abriram um item")                        |
| `agenda_items_opened`      | Itens da pauta abertos                       | trends: `agenda_item_opened`, breakdown `item`, `ActionsBarValue`, last 90 days                                         |
| `agenda_first_game_funnel` | Pauta: da primeira partida ao jogo terminado | funnel within 7 days: `agenda_shown` {`first_game`: true}, `agenda_item_opened` {`item`: `first_game`}, `game_finished` |
| `agenda_by_pending_count`  | Pautas por número de pendências              | trends: `agenda_shown`, breakdown `pending_count`, `ActionsBarValue`                                                    |

"Cliques da Central por destino" keeps its query. Only its description changes, to say the clicks
now come from the agenda. In `featureCatalog.ts` the five `central.*` descriptions say "agenda row"
instead of "decisions strip row"; the names do not change.

RED-130's `existingDashboards.test.ts` snapshots every engagement chart's key, events and query.
The four additions change that snapshot. It is updated on purpose with `-u` on that one file,
and the diff is checked to hold only the four new entries.

**Rationale**: the spec's Measurement section, constitution VI, and the 300 lines
`engagementDashboard.ts` would pass by far: it is 514 lines already, and a separate file keeps the
growth there to one line.

**Alternatives considered**: a new dashboard. The spec names the engagement dashboard. Rejected.

## R12. Copy (FR-015)

**Decision**: from the artboards, in English: heading "This week"; counter "N pending" (the items
shown, minus an answered press) or "All clear"; empty state "Nothing pending. Advance the week."
with the green check and no second line; CTAs Play, Resume, Answer, Market, Renewals, Draft,
Roster, Job. Every other title and reason is the strip's text on `main` (FR-005 "as today").

Two wording points the owner may want to look at (no artboard shows them):

- The draft row keeps today's reasons ("Pick 1.05", "Your next pick: 1.14", "Week 1 starts after
  the draft"). The spec's clarification says the draft item "says that week 1 waits for it", and
  today that text only shows when no pick is known. The plan follows FR-005's "as today".
- The playoff titles in R4.

## R13. Tests and the revert proof (constitution II)

**Decision**: tests are written first, per story, and each one is shown to fail with its change
reverted. Server rules and the builder are plain unit tests. `hasFinishedCareerGame` and `getHub`
run on PGlite (`createTestDatabase`, `openServerTestDatabase`, `teamPlayerForTest`). The card,
rows, content and hooks use Testing Library with the mocked `trackEvent` and the mocked
`next/navigation`. The analytics use the catalog, chart and snapshot tests. During the build, only
the touched test files run. The full suites of `@endzone/league` and `@endzone/website` run once,
in Polish.
