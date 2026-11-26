# Research: Central With Less Scrolling, Blocks on the Right Tabs

Each decision names what was read in the code or on the boards, so the build does not rediscover it.
The three owner decisions of 2026-11-26 (existing tabs, News and Job as tabs, press conference on
the Central while pending) are requirements now, not choices; R1 records only how the plan carries
them. Board names are the canvas "Redzone Boss Admin" files (`CentralProposal`, `CentralTodo`,
`CentralGameCard`, `CentralTeamCard`, `CentralDivision`, `CentralCalendar`, `ScheduleReceiving`,
`CentralProposalPhone`).

## R1. How the owner decisions are carried

- **Decision**: the blocks move to the career bar's existing screens (FR-001); the bar gets `News` and
  `Job` tabs (FR-013); the press question is answered from the Central while `snapshot.press.status ===
'pending'` and recorded on the Job page afterwards (FR-008, FR-009). `CentralAlt` (sub-tabs) is
  not built.
- **Rationale**: stated by the owner. The code agrees: `careerPaths.ts` already lists News and Job
  (so the bar shows on them), and Roster, Schedule, Standings, Market, Renewals and Draft already
  hold their subjects.
- **Alternatives considered**: sub-tabs inside the Central (rejected by the owner); a "League news" and a
  "Job" link on the Central (rejected by the owner, FR-013).

## R2. The Central's layout and where the phase blocks sit

- **Decision**: from `lg`, a grid `1.5fr 1fr` with `items-start` and `max-w-7xl` centred (the boards'
  `max-width: 1280px`; the other career pages already use `mx-auto max-w-7xl`). Left column: week card
  then the strip. Right column: team card then division table. Below `lg`: one flex column in the
  order week card, strip, team card, division table (FR-003), done as today with `order-1..4` on
  wrappers of `display: contents` columns. The phase blocks are a second band under the grid, in
  the DOM after it: a grid of up to two columns from `lg` holding `OffseasonSummary`, `SeasonHonors`
  and `PlayoffPicture`, then `SeasonBracket` full width as today.
- **Rationale**: the boards draw a regular-season week, so they say nothing about the phase blocks;
  the spec leaves their place to the boards and fixes only the order below `lg` (FR-003) and that
  they leave when the phase passes (US4). A band after the grid is the one place where both hold with
  no `order-*` juggling: on a phone it is after the division table, on a desktop it is under the
  first screen the strip has to fit in (FR-002), and it never moves the strip. The count stays
  within SC-003: week card, strip, team card, division table plus at most four phase blocks is 8.
- **Alternatives considered**: putting the phase blocks in the left column under the strip (on a
  phone they would need `order-*` to come after the division table, and in the offseason they would
  push nothing the coach needs off screen either, so no gain); keeping them in the right column as
  today (the board's right column is the team card and the division table only).

## R3. Playoff picture: the spec keeps it, the boards omit it

- **What differs**: `CentralToday` (the page as it is, every conditional block on) shows a Playoff
  picture in the right column; `CentralProposal`, `CentralProposalPhone` and `ScheduleReceiving`
  show none, and `ScheduleReceiving` does not list it among the things Schedule receives. The spec
  (FR-001, US4) keeps `PlayoffPicture` on the Central while `snapshot.playoffs` exists.
- **Decision**: build it as the spec says. `PlayoffPicture` stays on the Central, in the phase band
  (R2), while `snapshot.playoffs` is set, and is gone otherwise.
- **Rationale**: the instruction for this plan was that the board wins unless the spec gives a
  reason, and the spec gives one: the block is what matters this week during the playoffs (US4).
  Reading the code makes the two agree. `buildHubSnapshot.ts` sets `playoffs` only when
  `season.status === 'playoffs'`, so in the regular-season week the boards draw it is `null` and
  absent, as on the boards. The board omission is the regular-season case, not a decision to drop
  the block. The Schedule's Playoffs tab does not replace it: `SeedingCard` lists the wild card
  seeds from the stored seeding, while `PlayoffPicture` shows each seed's status for the round
  (Bye, Eliminated, advancing) from `playoffStatus.ts`, which the Playoffs tab does not show.
- **Risk**: the owner approved both the spec and the boards; if "the playoff picture leaves the
  Central" was meant for the playoff weeks too, the cost to follow is one wrapper in `hqContent.tsx`
  and one test. Reported to the owner at the end of the plan; the build does not wait for it.
- **Alternatives considered**: dropping the block now (the board's literal reading; it removes the
  only place that says "Bye" or "Eliminated" per seed during the playoffs and is a scope change the
  spec does not make).

## R4. The strip: a pure function of the snapshot

- **Decision**: `buildDecisionRows(snapshot)` in `game/lib/career/decisionRows/buildDecisionRows.ts`
  takes `Pick<HubSnapshot, 'press' | 'draft' | 'tradeProposals' | 'renewals' | 'job'>` and returns
  the rows in the order of FR-006: press, draft, roster over limit, trade offers, renewals, job. A
  row is a plain object (`data-model.md`). The component only maps rows to markup. Texts are built
  from snapshot fields only (counts, `slotLabel`, `weeksLeft`, `topLeaving.name`, `job.deltas`).
- **Rationale**: the state-to-row table (FR-005) is the part most likely to break and the part
  SC-005 asks to test per state; as a pure function it is tested with plain objects, and the
  component test then only checks rendering, order and the click. The data is already in the snapshot
  (read in `loadDraftBlock.ts`, `RenewalsBlock`, `TradeProposalsBlock`, `JobStanding`), so nothing is
  fetched.
- **Row texts** (English): see `contracts/decisionsStrip.md`. They follow the spec's FR-005 column
  "Says" and the board's `CentralTodo` wording; where the board names invented data (the Falcons and
  Saints, Marcus Bell, pick 1.14), the row uses the snapshot's own (the deadline week, the best
  leaving player's name, `slotLabel`).
- **The job row**: only at `pressure` and `hot_seat` (FR-011); its tone is `bad` at `hot_seat` and `mid`
  at `pressure`. The board has no job row; the spec adds it (spec Assumptions: the owner may drop it).
  It reuses `central.job` so nothing is lost for the dashboard.
- **The count pill**: "N waiting" counts the rows, the job warning included, as the board's
  `rows.length` does; "All clear" when none.
- **Alternatives considered**: deriving rows inside the component (mixes data and markup, harder to
  test per state); a `DecisionRow` union per kind with its own component (six near-identical
  components; one row component with a `kind` already differs in only the press case).

## R5. The press question opens in place

- **Decision**: the press row is a `<button>` ("Answer here", `aria-expanded`, `aria-controls`) that
  opens the existing `PressBlock` body under the row, inside the strip's card: the question, the
  four answers (`PressAnswerList`), the error line and the expiry note, unchanged text and
  validation. `PressBlock` loses its own `HqBlock` card (a card inside the card would double the
  border) and gains `onAnswered`. After a successful answer the same body shows
  `PressAnsweredPanel` as it does today, the row reads "Press conference answered" and the strip's
  count drops by one; the row disappears when the next snapshot says the question is answered
  (spec: "after it is answered, it leaves the Central"). `answerPress` is not changed and does not
  refresh the page; the answered panel stays visible until the coach leaves or reloads, so the
  coach sees the effect they caused.
- **Rationale**: FR-008 leaves "open or as a row that opens in place" to the boards; `CentralTodo`
  draws a row with "Answer here →". Opening in place keeps the row at 44 px so the strip fits the
  first screen (SC-001). The expanded body can push the strip past the fold; that is the coach's own
  action, and the measured state (FR-002) is the collapsed one.
- **Event note**: `press_question_viewed` was sent when the open question was rendered. The row
  keeps `PressViewTracker` mounted while the question is pending, so the event still goes out once
  per question when the row first shows; counting a view at the first show, not at the click, keeps
  its numbers comparable with the weeks before the release. The event's description in
  `eventCatalog.ts` is reworded ("shown on the Central's strip").
- **Alternatives considered**: always-open press body inside the strip (pushes the strip to about
  600 px and breaks SC-001 whenever a question is pending); a dialog (a second pattern for a form of
  four buttons; the artboard shows a row).

## R6. How the receiving screens get their data

- **Decision**: each page already calls `getHub(player)` and publishes it through `<CareerHub>`. The
  page passes the part its screen needs as a prop, the way `app/play/roster/page.tsx` already passes
  `payroll={hub?.roster ?? null}`: Schedule gets `calendar = { upcoming, results }`, Job gets
  `press = hub?.press ?? null`, Market gets `poolCount = hub?.market.freeAgentCount ?? null`, Roster
  uses the `payroll` prop it already has (it is the whole `HubRoster`, so it carries
  `averageOverall` and `topPlayers`). No `useCareer()` in these screens: the props make their tests
  plain renders and they work before `CareerHub`'s effect has run.
- **News and Job tabs**: `careerTabs.tsx` gets `{ to: gamePaths.news, label: 'News' }` and
  `{ to: gamePaths.job, label: 'Job' }` after Standings and before Market, the order the issue and
  `careerPaths.ts` use; `alsoActiveOn` and its helper are deleted because no tab needs them any more.
  The bar already scrolls sideways (`overflow-x-auto`) and the tab height is 44 px below `sm`.
- **Alternatives considered**: reading the snapshot with `useCareer()` in each screen (would show a
  loading state on the screen even though the page already holds the data); adding the fields to
  each page loader (`getJobPage`, `getWeek`) in `@endzone/league` (server work for data the
  snapshot already carries, and a change outside the layout request).

## R7. The additions the boards do not draw, and the checks the spec left to the plan

Read in the code; each result is now a task and a test.

- **Schedule** (drawn by `ScheduleReceiving`): the Regular Season tab becomes the week selector on
  top, then a grid `2.2fr 1fr` from `lg`: the games on the left, the calendar card on the right.
  `TeamCalendar` moves as it is; its "Full schedule" link goes (the card is on that page; feature
  `central.team_calendar` goes with it); its section gets the accessible name "Your season". "Around
  the league" needs nothing: `ScheduleView` already lists "Other games" of the selected week with
  `otherGamesSummary` (live and final counts) and opens on `defaultScheduleWeek(season)`. In the
  playoffs the Playoffs tab opens first; its bracket shows each game's score and a "Final" or
  "Scheduled" state per round (`bracketColumns.ts`, `bracketGame.tsx`) but no live count. The counts
  survive on the Regular Season tab, one click away, because its week selector reaches the playoff
  rounds (`totalWeeks + 4`) and lists the round's other games with `otherGamesSummary`. The task for
  this row asserts the live and final counts on that tab for a playoff week; it adds nothing to the
  bracket.
- **Roster** (not drawn): the page already shows `RosterSummary` counts and the `PayrollBar`. It
  gets a block "Team OVR and top players" (`rosterHighlights`) built from `payroll.averageOverall`,
  `payroll.count` and `payroll.topPlayers`, beside the payroll block in a two-column grid from `lg`.
  Markup follows what `RosterPulse` drew (OVR and count tiles, then the top three with position,
  number, name and overall); the "Roster" link goes (it is the Roster).
- **Job** (not drawn): a "Press conference" block (`latestPress`) after the goal and trust chart row
  and before the history table, showing the week, the kind, the question, the answer chosen and
  `PressAnsweredPanel` (its effect on the three meters). When the latest press item is still pending,
  or there is none, the block is absent; nothing explains the absence (the Central holds the
  pending one).
- **Market, Free agents tab** (not drawn): `FreeAgentsTab` shows the coach's cap space but not the
  pool's size, which `MarketBlock` showed as `freeAgentCount`. The header gets "N in the pool"
  beside the cap space, from the hub's `market.freeAgentCount` (the unfiltered total; the list
  below is filtered). The Cap tab already shows cap space, payroll, floor and the window pill
  (`MarketHeader`, `CapTab`).
- **Renewals**: `ExpiringList` shows each row's position, age, the ask and the years, and
  `CapStrip` the counts. The "best player leaving" is the first of the list the coach sees; the task
  asserts the list shows the ask and the best leaving player's name. Nothing to add.
- **Draft**: `ClockPanel` already says "N rookies signed on 4-year slot contracts, $X on the payroll"
  and the roster-over-limit warning; `RookieClass` lists the coach's picks with OVR and contract.
  The top pick is the coach's best pick (`loadDraftBlock.ts` `best`), visible in that table.
  Nothing to add; the task asserts the three facts on the screen.
- **Trades**: `TradesTab` shows the offers, their expiry and the deadline (`TradeProposalList`,
  `TradeDeadlineStrip`). **News**, **Job** (meters, goal, history): unchanged.
- **Risk**: three screens change without a board (Roster, Job, the Free agents header). They use
  existing components and tokens; the owner looks at them in the browser check and may redraw.

## R8. What is deleted and what stays

- **Deleted whole folders** (own tests included): `hq/newsBlock`, `hq/jobBlock` (with
  `jobFactorRow`, used by nothing else), `hq/tradeProposalsBlock`, `hq/renewalsBlock`,
  `hq/draftBlock` (with `draftStats`), `hq/marketBlock`.
- **Deleted main files only**: `hq/aroundTheLeague/aroundTheLeague.tsx`, `hq/recentResults/recentResults.tsx`,
  `hq/rosterPulse/rosterPulse.tsx`, each with its test and `types.ts`. Their `components/` stay
  because other screens import them: `LeagueGameRow` (`weekRecap`), `OutcomeChip` (`recapTeamLine`,
  `resultLine`, `gameHistory`), `ResultRow` (`teamCalendar`), `PayrollBar` (`rosterScreen`). Moving them
  is a rename sweep outside this issue's requirements; a later change can do it.
- **Kept although the Central stops sending them**: `newsAddress({ from: 'central' })` and
  `readNewsQuery`'s `from=central` parsing stay because FR-016 keeps old addresses valid.
- Also deleted: `hqContentMarket.test.tsx` (it tests `MarketBlock`).

## R9. Analytics

Carried out in `contracts/analytics.md`. Decisions:

- `news_item_opened` has one sender (`newsBlockItem.tsx`), which is deleted: the event leaves
  `eventCatalog.ts` and `eventProperties.ts`, and the chart `news_central_follow` ("Notícias da Central
  seguidas") is **removed**, not repointed. The News tab's visits are already on `news_views_daily`
  ("Visitas à página de notícias"); a second chart of the same event only by source would show one
  line falling to zero by design.
- `NewsViewSource` keeps `central` because FR-016 keeps `?from=central` valid and `readNewsQuery`
  still produces it. `JobViewSource` loses `central`: its only sender, `JobBlock`, is deleted;
  `job_status_viewed` from the Job tab and page uses `job_page`. The "Cargo visto por dia" chart
  breaks down by `status`, so it does not change.
- The new chart "Cliques da Central por destino" lists one series per destination feature
  (`central.trade_proposals`, `central.renewals`, `central.draft`, `central.roster_cut`,
  `central.job`), each a `feature_used` with an `exact` filter on `feature`, as a bar value.
  `chartQueries.ts` supports only `exact` property filters (`TrendSeries.properties` is a
  `Record<string, string | boolean>` written with operator `exact`), so a "starts with `central.`"
  filter is not possible; listing the features is the fallback the spec names. `press_conference`
  (the answer) stays on "Recursos usados" and is not a click on a destination.
- Features removed with their last sender: `central.news` (`newsBlock`), `central.market`
  (`marketBlock`), `central.roster_pulse` (`rosterPulse`), `central.team_calendar` ("Full schedule"
  link). Added: `central.roster_cut`. `central.draft`, `central.renewals`, `central.trade_proposals`,
  `central.job` keep their keys and get a new description (the strip's row, not a block's link).
  `central.bracket`, `central.offseason_summary`, `central.division_table`, `central.no_games`,
  `central.simulate_rest`, `central.watch_games` are unchanged.
- The tabs' own openings are counted by existing features (`news`, `job_security`, `market`,
  `draft`, `renewals`): nothing to add.

## R10. The compact week card

- **Decision**: from `lg` the card takes the board's compact values with `lg:` classes in the
  existing files, no prop: padding 16, section gap 12, logos 44 px (the `TeamMark` takes a
  `className`), the Play button 48 px, and the two "In division" lines joined into one line with a
  middle dot (`lg:flex lg:gap-x-2`, no top border on the second). Below `lg` the full card of
  today (the phone board uses the full card).
- **Rationale**: the board's compact is a desktop rule (`compactCard: phone ? false : true`). Classes
  keep one component, no client-only media query, no layout shift on first paint, and leave the
  card's states and events untouched (FR-004): only spacing and sizes change.
- **Alternatives considered**: a `compact` prop set by a media-query hook (a flash of the full card
  on load, a new hook to test); a second card component (two copies of the state machine).

## R11. Fit at 1440×900

- **Estimate** (to be measured in the browser, the real check): the game shell header 56 px, the
  career bar about 56 px, `page-content` padding 32 px leave about 756 px. The compact week card is
  about 300 px (board), the strip header 45 px plus six rows of at most 46 px (about 320 px), a
  16 px gap: about 640 px. The right column (team card about 260 px, division table about 230 px)
  is shorter. The expanded press body adds about 250 px and is outside the measured state.
- **Rule**: if the browser check shows the strip's last row below the fold, the fix is in spacing
  (row padding, the compact card's gap), never in dropping a row.

## R12. Statements in the spec the code corrects

Recorded here because the spec is the owner's text and is not rewritten for them:

- The spec says the roster-over-limit warning exists "only in `DraftBlock`". It also exists on the
  Draft screen (`ClockPanel`: "Roster at N: cut down before week 1."); the Roster page has none. The
  strip's row (FR-005) is still the right addition: it reaches the coach on the Central and links to
  the Roster, where the cut is made.
- The board's press row says "answer before Week 9". The code knows only that the question expires
  "when your next game is played" (`PressBlock`'s note); the row uses that text.
- `RecentResults` is the first five of `snapshot.results`; the calendar's Results tab shows the
  same list, so no information is lost when the block goes, as the spec says.

## R13. `hqPreview.webp`

The site's home shows `public/hqPreview.webp`, a capture of the old Central. The spec keeps it out of
scope (Assumptions); this plan does not touch it and the final report names it so the owner can
retake it with `yarn db:demo-league` (`docs/DEMO_LEAGUE.md`) when the build is merged.

## R14. Boards against the contracts

Read from the exported board sources (CentralProposal, CentralProposalPhone, CentralTodo,
CentralGameCard, CentralTeamCard, CentralDivision, ScheduleReceiving). CentralCalendar was not
compared in detail; the calendar card is the existing `TeamCalendar`. No board contradicts a contract.
The differences below are copy in the boards' sample rows and were built as the contracts say:

- The boards' strip rows use sample copy: press "answer before Week 9", trade detail "Falcons and
  Saints, expire after week 7", roster "cut to 53 before Week 1", CTAs with a trailing arrow. The
  contracts' texts (`contracts/decisionsStrip.md`) are what was built; link CTAs keep the arrow
  through `HqLink`, the press button is "Answer here" with the arrow.
- The board's team card and compact week card (padding 16, gap 12, 44 px marks, 48 px Play button,
  "In division · Vikings · 2nd in NFC North" on one line) match `contracts/decisionsStrip.md` sections
  4 and 5.
