# Contract: the Central and its "Your decisions" strip

What the Central (`/play/dashboard`) exposes after the change: which blocks it renders, in which
order, the strip's rows with their texts, addresses and events, and the strip's component props. The
address of the page does not change; `gamePaths.dashboard` and `gamePaths.dashboardRecap` stay.

## 1. The Central's blocks and their order

`HqContent` (`game/components/hq/hqPage/components/hqContent/hqContent.tsx`), when the state is ready
(`HqSkeleton`, `HqError` and `HqNoSeason` are unchanged in role).

| DOM order | Block              | Shows when                             | From `lg` (1440×900) | Below `lg` (390 px) |
| --------- | ------------------ | -------------------------------------- | -------------------- | ------------------- |
| 1         | `WeekGameCard`     | always (its own states)                | left column, compact | first, full         |
| 2         | `DecisionsStrip`   | always (empty line when nothing pends) | left column, under 1 | second              |
| 3         | `TeamCard`         | always                                 | right column, first  | third               |
| 4         | `DivisionTable`    | always                                 | right column, second | fourth              |
| 5         | `OffseasonSummary` | `snapshot.offseason !== null`          | phase band           | after 4             |
| 6         | `SeasonHonors`     | `snapshot.seasonResult !== null`       | phase band           | after 5             |
| 7         | `PlayoffPicture`   | `snapshot.playoffs !== null`           | phase band           | after 6             |
| 8         | `SeasonBracket`    | `bracket !== null` (the page read one) | full width, last     | last                |

The Central renders none of `AroundTheLeague`, `NewsBlock`, `JobBlock`, `TradeProposalsBlock`,
`RenewalsBlock`, `DraftBlock`, `MarketBlock`, `RecentResults`, `TeamCalendar`, `RosterPulse`
(FR-001), and has no tabs or second level of navigation of its own. The recap of the week just closed
(`WeekRecap`) still opens over the page.

Grid: `lg:grid lg:grid-cols-[1.5fr_1fr] lg:items-start`, centred in `max-w-7xl`, gap 16 px
(`gap-4`). Below `lg` the same wrappers are `display: contents` inside one flex column and carry
`order-1` to `order-4`. The skeleton uses the same grid with four placeholders (the week card, the
strip, the team card, the division table).

## 2. The strip

Component: `DecisionsStrip` (`game/components/hq/decisionsStrip/decisionsStrip.tsx`).

```ts
interface DecisionsStripProps {
  source: Pick<HubSnapshot, 'press' | 'draft' | 'tradeProposals' | 'renewals' | 'job'>;
}
```

Markup: a `<section aria-labelledby>` card, header with the `<h2>` "Your decisions" and a pill; below it
either the empty line or a `<ul>` with one `<li>` per row. The pill reads "N waiting" (tone `mid`)
when N ≥ 1, "All clear" (tone `good`) otherwise. N counts the rows except a press row answered in
this visit.

### Rows (FR-005, FR-006): text, address, feature

Order: press, draft, roster over limit, trade offers, renewals, job. The plural rule is `1` singular,
anything else plural. `week(s)` follows the same rule.

| Row          | Title                                                                   | Detail                                                                                                                                                                             | Control (label, target)                                              | Feature sent on click                  |
| ------------ | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------- |
| Press        | `Press conference`; after the answer `Press conference answered`        | `Expires when your next game is played`; after the answer `Its effect is on the Job page`                                                                                          | button `Answer here` (after the answer `Show`/`Hide`)                | none; `press_conference` on the answer |
| Draft        | `Draft: you are on the clock`, `Draft: in progress` or `Draft: up next` | on the clock `Pick 1.14` (`slotLabel(currentSlot)`; `Week 1 waits for the draft` when null); otherwise `Your next pick: 1.14` (`nextCoachSlot`) or `Week 1 starts after the draft` | link `Draft`, `/play/draft`                                          | `central.draft`                        |
| Roster cut   | `Roster at 56`                                                          | `Cut down to 53 before week 1`                                                                                                                                                     | link `Roster`, `/play/roster`                                        | `central.roster_cut`                   |
| Trade offers | `2 trade offers waiting`                                                | `Deadline: end of week 7` and ` · 2 weeks left` while `weeksLeft` is not null                                                                                                      | link `Market`, `marketAddress('trades')` = `/play/market?tab=trades` | `central.trade_proposals`              |
| Renewals     | `3 players to renew`                                                    | `<topLeaving.name> is the best leaving` or, with no `topLeaving`, `They go to free agency if not renewed`                                                                          | link `Renewals`, `/play/renewals`                                    | `central.renewals`                     |
| Job          | `Job: Under pressure` or `Job: Hot seat` (`STATUS_LABELS`)              | `Owner +2, fans -1, locker room 0 since the last game` (`signed` of `job.deltas`)                                                                                                  | link `Job`, `/play/job`                                              | `central.job`                          |

"In progress" is the draft with `currentOverall > 1` while `state` is `waiting`; "up next" is the
same state at pick 1 or `currentOverall` null (`DraftBlock`'s rule today). Trade offers show while
`tradeProposals !== null` and `count > 0`; renewals while `renewals !== null` and `leaving > 0`.

Every link control is an `<a>` through `HqLink` (`className` sets the 13 px semibold style of the
board) with `min-height: 44px` on a phone, reachable by keyboard, and sends
`trackEvent('feature_used', { feature })` on click (FR-010).

### The press row

- A `<button type="button">` with `aria-expanded` and `aria-controls` toggles a region under the row.
- The region holds `PressBlock`'s body: kind label and question, `PressAnswerList` (four buttons),
  the error line `The answer could not be sent. Try again.` (or the server's message), the note
  `Unanswered, it expires when your next game is played. The effect shows after you answer.`; after
  the answer, `PressAnsweredPanel` (tone, text, effect on the three meters, note).
- `PressViewTracker` mounts with the row and sends `press_question_viewed { kind }` once per
  question.
- `answerPress` (Server Action), its input and its events (`press_answered`, `press_question_expired`)
  are unchanged.

### Empty state (FR-007)

When no row exists, the strip keeps its header and shows, in place of the list, a check mark and the
two lines `Nothing waiting on you this week` and `No press conference, offers, contracts, draft pick
or roster cut is pending.`, with the pill "All clear".

### Row lifetime

A row exists only while its snapshot state holds (spec, Edge Cases). There is no dismissal, no
persistence and no stale link: the next snapshot rebuilds the list.

## 3. Addresses

No new route. These are opened by the strip, all existing in `gamePaths.ts` and `marketAddress.ts`:
`/play/draft`, `/play/roster`, `/play/market?tab=trades`, `/play/renewals`, `/play/job`. The addresses
`/play/news`, `/play/news?from=central`, `/play/job` stay valid (FR-016) and are now also the News and
Job tabs of the career bar.

## 4. The week card's compact form (from `lg`)

No prop and no behaviour change (FR-004). From `lg` the card uses padding 16 px, a 12 px gap
between its parts, 44 px team marks, a 48 px Play button, and the two "In division" lines on one
line separated by a middle dot; below `lg` it is the card of today. Its buttons, labels
(`Play`, `Resume`, `Draft first`), advance and playoff actions, and its events (`week_advanced`,
`game_started`, `week_recap_viewed`, `central.simulate_rest`, `central.watch_games`, `central.no_games`)
are untouched.

## 5. The team card

`TeamCard` gains `roster: Pick<HubRoster, 'averageOverall' | 'count'>` and a third cell "Team OVR"
with `averageOverall` in the primary colour and `<count> players` under it (the board's cell). With no
division position the card shows Record and Team OVR only.
