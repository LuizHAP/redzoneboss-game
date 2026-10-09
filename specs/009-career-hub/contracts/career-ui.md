# Contract: Career bar and HQ screen

What the coach sees and can do. The visual treatment (sizes, spacing, colors, type) comes from the
approved design (research R13). This contract fixes content, copy, states and behavior. All copy is
in English (FR-026).

## Career bar

**Where**: under the app header on `/dashboard` (HQ), `/roster`, `/schedule` and `/standings`, only
when a team is selected. Never on `/game/$gameId`, `/login`, `/signup`, `/franchise`, `/profile`,
`/help`, `/about` or `/` (FR-001, FR-004).

**Behavior**: sticky under the 56 px header while the page scrolls. It reads the same snapshot as HQ
(research R9).

| Element   | Content                                                         | Rule                                                                                                                                                                                         |
| --------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Team mark | logo, or the abbreviation on the primary color in the secondary | `TeamMark` (shared by HQ)                                                                                                                                                                    |
| Team name | "Green Bay Packers"                                             | `city` + `name`                                                                                                                                                                              |
| Week line | "Week 7 · 2026 Regular Season · 3-3-0"                          | `currentWeek`, `year`, phase label (R10), `W-L-T`; with no season: "2026 Season · Not started", the year Start season creates; with no games left: "2026 Regular Season · Complete · 10-7-0" |
| Tabs      | HQ · Roster · Schedule · Standings                              | links; the current route's tab is marked active (`aria-current="page"`)                                                                                                                      |

No Front Office or Market tab (FR-005). Below the `sm` breakpoint the tab strip scrolls sideways
inside the bar and the page never does (SC-006).

## HQ page states

Exactly one page state is shown.

| State     | When                        | Content                                                                                                                                                            | Action                                          |
| --------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------- |
| No team   | no team selected            | none                                                                                                                                                               | redirect to `/franchise` (FR-022)               |
| Loading   | first load, no snapshot yet | a placeholder of the three columns                                                                                                                                 | none (FR-019)                                   |
| Error     | the snapshot request failed | "Couldn't load your franchise", "The server didn't respond. Your save is safe — nothing was simulated."                                                            | "Try again" reloads (FR-020)                    |
| No season | `season` is `null`          | "2026 Season" (the year Start season creates), "No active season", "Your franchise is ready. Starting the season generates the 17-week schedule for all 32 teams." | "Start season", same requests as today (FR-021) |
| Content   | otherwise                   | the blocks below                                                                                                                                                   |                                                 |

The development tools (Change Team, Reset Season) show in every state except No team and Loading.
They sit apart from the career content, with today's behavior: Reset Season keeps its confirmation
and reload (FR-023).

## HQ blocks

Desktop: three columns, left · center · right. Narrow screens: one column, in the order given in
the last column (FR-024, research R11).

| Block             | Column | Content                                                                                                                                                                                                   | Link            | Mobile order |
| ----------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ------------ |
| Week's game card  | center | see below                                                                                                                                                                                                 | —               | 1            |
| Division table    | right  | titled "NFC North"; 4 rows: rank, mark, team name, "You" on the user's row, W-L-T, PCT (`.667`), point differential (`+30`); the user's row highlighted                                                   | Standings       | 2            |
| Team card         | left   | mark, "Green Bay", "Packers", "NFC · North Division", W-L-T, "2nd" "in NFC North", stadium ("Lambeau Field", "81,441 seats")                                                                              | —               | 3            |
| Around the league | center | "Week 7 · 8 live · 2 final" in the header ("—" with no games); every game of the week: away above home, with marks, scores (none while scheduled), Scheduled / Live / Final; empty: "No games this week." | —               | 4            |
| Recent results    | center | "Last 5" in the header; up to 5, newest first: W / L / T, "Wk 6", vs / @, opponent ("Dallas Cowboys"), score ("24–31"); empty: "No games played yet"                                                      | —               | 5            |
| Calendar          | right  | tabs Upcoming (up to 5: "Wk 7", vs / @, opponent, "Sun Oct 18") and Results (the same list as Recent results)                                                                                             | "Full schedule" | 6            |
| Roster pulse      | left   | "Team OVR" (average), "Players" (count), top 3 (position, number, "M. Hill", OVR), payroll against the cap ("$646.6M / $255.4M cap") with "$16.8M cap space" or "$391.2M over the cap"                    | Roster          | 7            |

## Week's game card

| State        | Shows                                                                                                                                                                                                                                                                                                                                       | Primary action                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `gameDay`    | header "Week 7", "Sun Oct 18", "Game day"; away team on the left and home team on the right, each labeled Away / Home with city, name and record; "Starters OVR" for both as a bar and "OVR edge: GB +3" (or "Even"); division position                                                                                                     | **Play**: opens `/game/$gameId` for `game.id` (FR-010)   |
| `inProgress` | same as game day, the header badge "Live"                                                                                                                                                                                                                                                                                                   | **Resume**: opens `/game/$gameId` (FR-010, research R12) |
| `weekDone`   | header "Final"; both scores; "Packers beat the Saints 27–20" (or "lost to the", or "and … tied") and "Record now 4-3-0". In a bye: header "No game scheduled" and "Bye", "Bye week", "Green Bay is off in Week 7. The rest of the league plays on." Then "Up next" "@ Chicago Bears 1-5-0", "Week 8 · Mon Oct 19" when there is a next game | **Advance to week 8**                                    |
| `noGames`    | header "Season", "2026 Regular Season", "Complete"; "Regular season complete" (playoffs: "Season over", completed: "Season complete"); "Green Bay finished 10-7-0, 2nd in the NFC North." plus, in the regular season, "The playoff bracket hasn't been generated yet."                                                                     | link **View schedule**                                   |

**Advancing** (FR-011, FR-012):

- While it runs, the button is disabled and shows the flow's progress text ("Simulating remaining
  games (3/15)..."). Further presses do nothing.
- On success, HQ reloads the snapshot and shows the new week's card.
- On failure, the card shows "The week did not advance." with the server's reason and a "Try again"
  action. The rest of HQ stays usable.

## Test ids

| Id                  | Element                                           |
| ------------------- | ------------------------------------------------- |
| `dashboard-page`    | HQ page root (kept for the Playwright specs)      |
| `career-bar`        | the bar                                           |
| `week-game-card`    | the card, with `data-state` set to the card state |
| `hq-advance-button` | the advance action                                |
