# Contract: where each removed block lives now

The screens that receive what the Central dropped, with the data they take, the visible text and the
test each row of FR-012 gets (FR-015, SC-004). Paths are under `packages/website/`. "Hub" is the
`HubSnapshot` every career page already reads with `getHub(player)`.

## The career bar (FR-013)

`game/components/career/careerBar/components/careerTabs/careerTabs.tsx`. Tabs in this order:
`HQ` (`/play/dashboard`), `Roster`, `Schedule`, `Standings`, **`News`** (`/play/news`), **`Job`**
(`/play/job`), `Market`, then `Renewals` and `Draft` while their data exists. The HQ tab no longer
lights up on News or Job; each of them marks itself (`aria-current="page"`, `data-status="active"`)
on its own path and below it. The bar scrolls sideways on a phone as today. "← HQ" links on News, Job,
Market, Draft and Renewals stay (FR-016).

## FR-012 table: destination, data, what the coach sees, test

| #   | Block that left                                                                                                    | Destination (file)                                                       | Data                                                      | What the coach sees (test asserts)                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------ | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `AroundTheLeague`                                                                                                  | Schedule, Regular Season tab, "Other games" (`scheduleView.tsx`, exists) | `games` of the selected week                              | every other game with score and status; the summary `2 live · 3 final · Other games progress while you play`; the same for a playoff week             |
| 2   | `RecentResults`                                                                                                    | Schedule, "Your season" card, Results tab (`teamCalendar.tsx`)           | `calendar.results` (hub `results`, last 5)                | the five results with outcome chip and score, newest first                                                                                            |
| 3   | `TeamCalendar`                                                                                                     | Schedule, Regular Season tab, right of the games (`scheduleView.tsx`)    | `calendar.upcoming`, `calendar.results`                   | the region named `Your season` with the tabs `Upcoming` and `Results`; the empty lines; no `Full schedule` link                                       |
| 4   | `NewsBlock`                                                                                                        | News (`newsScreen.tsx`, exists)                                          | the page's own `news`                                     | the stories newest first, the importance 3 ones included; the News tab marked current                                                                 |
| 5   | `JobBlock`                                                                                                         | Job (`jobScreen.tsx`, exists)                                            | the page's own `page`                                     | three meters with deltas, the status pill, the goal, wins against expected, history with factors; the Job tab marked current                          |
| 6   | `TradeProposalsBlock`                                                                                              | Market, Trades tab (`tradesTab.tsx`, exists)                             | the page's own `trades`                                   | the offers with give, get and expiry, and the deadline strip                                                                                          |
| 7   | `RenewalsBlock`                                                                                                    | Renewals (`renewalsScreen.tsx`, exists)                                  | the page's own `page`                                     | renewed of total, cap space, will leave, and the best player leaving with his ask and years in the list                                               |
| 8   | `DraftBlock`                                                                                                       | Draft (`draftScreen.tsx`, exists)                                        | the page's own `page`                                     | the state and picks made of total; for a complete draft the rookies signed, the rookie payroll and the coach's top pick in "Your rookie class"        |
| 9   | `MarketBlock`                                                                                                      | Market, Cap tab and Free agents tab                                      | cap summary; `poolCount` from hub `market.freeAgentCount` | cap space, payroll, floor, the window pill; on the Free agents tab the line `N in the pool`                                                           |
| 10  | `RosterPulse`                                                                                                      | Roster (`rosterScreen.tsx`, new `rosterHighlights.tsx`)                  | `payroll` prop (= hub `roster`)                           | `Team OVR`, `Players` and the top players by overall with position, number and name; the payroll bar and counts it already had                        |
| 11  | `PressBlock`                                                                                                       | Central while pending; Job after (`latestPress.tsx`)                     | `press` prop (= hub `press`)                              | on Job, the week, the kind, the question, the answer chosen and its effect on owner, fans and locker room; nothing when the latest is pending or none |
| 12  | `OffseasonSummary`, `SeasonHonors`, `PlayoffPicture`, `SeasonBracket`, `DivisionTable`, `TeamCard`, `WeekGameCard` | the Central                                                              | the hub                                                   | present when their phase applies and absent otherwise (`hqContent.test.tsx`)                                                                          |

## Schedule, Regular Season tab (rows 2 and 3)

`ScheduleScreen` takes `calendar: { upcoming: HubGame[]; results: HubGame[] } | null` and hands it to
`ScheduleView`. Layout (board `ScheduleReceiving`): week selector full width on top; below it a grid
`lg:grid-cols-[2.2fr_1fr]`, games (your game, other games) on the left, `TeamCalendar` on the right;
one column below `lg`, the calendar after the games. The card is `TeamCalendar` as it is today: tabs
`Upcoming` (default) and `Results`, rows with week, `vs`/`@`, team mark, opponent and kickoff, or the
outcome chip and score, the empty lines `No games left on your schedule.` and `No games played yet`.
Only the footer's `Full schedule` link goes. The section has the accessible name `Your season`. No
calendar renders when `calendar` is null, when the season is missing or `upcoming` (the
`ScheduleEmpty` state). The Playoffs tab does not change.

## Roster (row 10)

`rosterHighlights.tsx` renders an `HqBlock` titled `Team OVR and top players`: the tiles `Team OVR`
(`averageOverall`, primary colour) and `Players` (`count`), the label `Top players` and the list
`<position> #<number> <F.> <Last> <overall>` for `topPlayers`. It sits beside the Payroll block in a
two-column grid from `lg` (one column below). `RosterSummary` and the Payroll block are unchanged.
Rendered only when the page has the hub (`payroll !== null`).

## Job (row 11)

`latestPress.tsx` renders an `HqBlock` titled `Press conference` between the goal/trust row and the
history table: header pill `Answered` and `Week N`, the kind label, the question, `PressAnsweredPanel`
for `press.answered`. `JobScreen` renders it only when `press !== null && press.answered !== null`.

## Market, Free agents tab (row 9)

`FreeAgentsTab` shows `N in the pool` next to `Your cap space:` in its header when `poolCount` is not
null (the pool's size before the filters).

## Not changed

News, Standings, Draft, Renewals and the Market's Cap and Trades tabs; `careerPaths.ts`;
`newsAddress`; `readNewsQuery`'s `from=central`; the Playoffs tab.
