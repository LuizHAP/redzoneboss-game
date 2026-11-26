# Quickstart: Central With Less Scrolling

Run from `.worktrees/red-128` (dependencies are installed). The feature is a layout change with no
server code, so the checks are Vitest suites and a walk through the screens in the Orca browser
against the artboards on the canvas "Redzone Boss Admin" (page "Carreira": "Central · proposta",
"Central · proposta, celular, tema claro", "Schedule · recebendo o calendário do time").

Never start the site's dev server (`CLAUDE.md`): it is already running. Find its port with
`lsof -iTCP -sTCP:LISTEN` if it is not 3000, and the folder it serves with `lsof -a -p <pid> -d cwd`.
For section 3 it must serve this worktree; if it serves another folder, stop and tell the owner.

## 1. Automated

```bash
# The strip: the row builder, the rows, the press row, the strip
yarn workspace @endzone/website run test game/lib/career/decisionRows game/components/hq/decisionsStrip game/components/hq/pressBlock game/components/hq/hqLink

# The Central: layout, blocks present and absent, skeleton, team card, week card, demo league
yarn workspace @endzone/website run test game/components/hq/hqPage game/components/hq/teamCard game/components/hq/weekGameCard game/screens/dashboardScreen

# The destinations: tabs, schedule, roster, job, market, news, renewals, draft
yarn workspace @endzone/website run test game/components/career game/components/schedule game/components/hq/teamCalendar game/components/roster game/screens/scheduleScreen game/screens/rosterScreen game/screens/jobScreen game/screens/marketScreen game/screens/newsScreen game/screens/renewalsScreen game/screens/draftScreen

# Measurement: the catalogs and the dashboards
yarn workspace @endzone/website run test lib/analytics

# Before the commit (constitution II and the quality gates)
yarn workspace @endzone/website run test
yarn typecheck
yarn lint
yarn prettier --check .
```

`yarn test:website` runs the same website suites as the line before the last. No league, engine or
shared test is touched; `yarn test` (every workspace) is the final gate before the pull request.

## 2. Revert check (constitution II)

Each row: remove or break the behaviour in the source, run the command, see the named test fail,
restore, see it pass. A test marked "passes at once" was green when written because an earlier task
built the behaviour; this table is what proves it. Record the failing names in the pull request.

| Behaviour removed                                                             | Test that must fail (file: case)                                                                                                                      | Run                                                                                    |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| a row is built without its state, or in another order                         | `buildDecisionRows.test.ts`: each state alone; all at once in the order of FR-006; none gives `[]`                                                    | `yarn workspace @endzone/website run test game/lib/career/decisionRows`                |
| a cleared state keeps its row                                                 | `buildDecisionRows.test.ts` and `decisionsStrip.test.tsx`: count 0, leaving 0, draft complete, `secure` and `stable` give no row                      | same, and `game/components/hq/decisionsStrip`                                          |
| the job row shows at `stable`, or the draft row at `complete`                 | `buildDecisionRows.test.ts`: job only at `pressure` and `hot_seat`; draft only at `on_clock` and `waiting`                                            | same                                                                                   |
| a row links to the wrong tab, or sends the wrong feature                      | `decisionRow.test.tsx` and `decisionsStrip.test.tsx`: href and `feature_used` per row                                                                 | `yarn workspace @endzone/website run test game/components/hq/decisionsStrip`           |
| the empty line is missing, or the pill says "0 waiting"                       | `decisionsStrip.test.tsx`: `Nothing waiting on you this week` and `All clear`                                                                         | same                                                                                   |
| the press row does not open in place, or loses the four answers               | `pressDecisionRow.test.tsx`: `aria-expanded`, four tones, the error line on a failed answer                                                           | same                                                                                   |
| the answer is not sent, or `press_conference` is not                          | `pressBlock.test.tsx`: `answerPress` called with the id and tone, `press_conference` sent, panel shown                                                | `yarn workspace @endzone/website run test game/components/hq/pressBlock`               |
| an answered press row still counts as waiting                                 | `decisionsStrip.test.tsx`: the count drops after an answer                                                                                            | `game/components/hq/decisionsStrip`                                                    |
| `press_question_viewed` is sent twice or never                                | `pressDecisionRow.test.tsx`: once per question                                                                                                        | same                                                                                   |
| the Central renders a moved block                                             | `hqContent.test.tsx`: none of the ten headings of FR-001 present; no tablist                                                                          | `game/components/hq/hqPage`                                                            |
| the strip comes after the team card on a phone                                | `hqContent.test.tsx`: DOM order week card, strip, team card, division table                                                                           | same                                                                                   |
| a phase block is always on, or never on                                       | `hqContentPhases.test.tsx`: each of the four with its state, none without                                                                             | same                                                                                   |
| the team card loses Team OVR or the count                                     | `teamCard.test.tsx`: `Team OVR`, `82`, `56 players`; two cells without a division position                                                            | `game/components/hq/teamCard`                                                          |
| the skeleton keeps the old three columns                                      | `hqSkeleton.test.tsx`: four placeholders in the new grid                                                                                              | `game/components/hq/hqPage`                                                            |
| the week card changes behaviour                                               | the existing `weekGameCard.test.tsx` and `dashboardScreen.test.tsx` cases (Play, Resume, Draft first, advance, recap) — passes at once, guards FR-004 | `game/components/hq/weekGameCard game/screens/dashboardScreen`                         |
| News or Job is not a tab, or HQ lights up on them                             | `careerBar.test.tsx`: tab order, `aria-current` on `/play/news` and `/play/job`, HQ not current there                                                 | `game/components/career`                                                               |
| the calendar is not on Schedule, or keeps "Full schedule"                     | `scheduleView.test.tsx`, `scheduleScreen.test.tsx`, `teamCalendar.test.tsx`: region `Your season`, tabs, results, empty lines, no link                | `game/components/schedule game/screens/scheduleScreen game/components/hq/teamCalendar` |
| other games lose the live and final counts on a playoff week                  | `scheduleView.test.tsx`: `1 live · 2 final · …` summary on a playoff week — passes at once                                                            | same                                                                                   |
| Roster loses the Team OVR or the top players                                  | `rosterHighlights.test.tsx`, `rosterScreen.test.tsx`: `Team OVR`, `Players`, three players by overall, payroll still there                            | `game/components/roster game/screens/rosterScreen`                                     |
| Job does not record the answered press conference                             | `latestPress.test.tsx`, `jobScreen.test.tsx`: question, answer, three effects; absent when pending or null                                            | `game/screens/jobScreen`                                                               |
| Free agents loses the pool's size                                             | `marketScreen.test.tsx`: `37 in the pool`; absent with a null count                                                                                   | `game/screens/marketScreen`                                                            |
| News, trades, renewals and draft screens lose what their blocks showed        | `newsScreen`, `tradesTab`, `renewalsScreen`, `draftScreen` cases of FR-012 rows 4, 6, 7, 8 — pass at once                                             | `game/screens`                                                                         |
| `news_item_opened`, a removed feature or `JobViewSource` `central` comes back | `catalogCoverage.test.ts` and typecheck; `engagementDashboard.test.ts`: no `news_central_follow`, the new chart's five series                         | `lib/analytics`                                                                        |

## 3. The Central and the tabs in the Orca browser

Use the account the owner signs in with locally. Check each step against the board named in
brackets, in the dark theme, then the 390 px steps in the light theme (the phone board is light).
Take a screenshot at each numbered step for the pull request.

States to reach (a row exists only while its state does; use a career that is in the state, or
advance one with the game's own controls, never with SQL on a real project):

- Press question pending: play or simulate one game; the question follows the game.
- Trade offers: in season, before the trade deadline, wait for the AI's offers.
- Draft on the clock or up next, and roster over the limit: after the season, start the next season
  and stop at the draft; finish the draft with the roster above the limit.
- Renewals: season complete, with players whose contracts end.
- Job warning: a losing run until the job reads "Under pressure" or "Hot seat".

1. Open `http://localhost:3000/play/dashboard` at 1440×900 in a regular-season week with the press
   question, trade offers and the job warning pending [CentralProposal]. The compact week card with
   Play, the "Your decisions" strip, the team card with Team OVR and the player count, and the
   division table are all visible without scrolling. Record the strip's last row's bottom edge.
2. Scroll: nothing below but the page's end. There are no Around the league, League news, Job
   security, Trade offers, Renewals, Draft, Market, Recent results, calendar or Roster pulse blocks,
   and no tabs inside the Central.
3. In the strip: each row's link goes to the tab it names (Market opens the Trades tab; Renewals;
   Draft; Roster; Job), and the browser's back returns to the Central. The `feature_used` sent by
   each click is proved by the Vitest click tests; the browser step only checks where the click lands.
4. Press row: "Answer here" opens the question and the four answers in place; answer one: the effect
   panel shows, the row reads "Press conference answered", the pill count drops by one. Open Job:
   the "Press conference" block shows the question, the answer and the three effects. Reload the
   Central: the press row is gone.
5. Clear what waits (answer the offers, renew, finish the draft, trim the roster): rows leave one by
   one; with none the strip reads "Nothing waiting on you this week" with "All clear" and the layout
   does not jump [CentralProposal, empty inset].
6. Resize to 390 px, light theme [CentralProposalPhone]: the order is week card (full), strip, team
   card, division table; a long row wraps in two lines; every link and the press button is at least
   44 px tall.
7. The career bar: News and Job are tabs between Standings and Market; HQ is not marked on
   `/play/news` or `/play/job`; the bar scrolls sideways at 390 px; "← HQ" still works.
8. Schedule, Regular Season tab at 1440 [ScheduleReceiving]: the week selector, then your game and
   the other games on the left and the "Your season" card (Upcoming, Results) on the right; at 390 px
   the card comes after the games. In a playoff week the Playoffs tab still opens first.
9. Roster: "Team OVR and top players" beside the payroll block. Market, Free agents tab: "N in the
   pool" beside the cap space, the Cap tab shows cap space, payroll and the floor.
10. In a playoff week, the offseason or the season's end, the phase blocks that apply (picture,
    honors, summary, bracket) show under the grid and are gone in a regular-season week.
11. Demo league (`yarn db:demo-league`, then reload): the strip and the team card show no real
    nickname or conference name; run `yarn db:reset` afterwards (it brings the real league back).

Record pass or fail with the screenshot for every step. A step that needs a state the local career
cannot reach is marked "not reached" with the reason, never "pass".

## 4. After the build

- `public/hqPreview.webp` still shows the old Central (spec, Assumptions): the owner retakes it from
  the demo league when the change is merged (`docs/DEMO_LEAGUE.md`).
- After the push, `yarn ci:local` on the pushed head posts the `local-ci` status the owner reads; after the
  merge `/finish-issue RED-128` runs `/sync-dashboards` (the dashboards changed).
