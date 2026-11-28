# Data Model: This Week's Agenda on the Central

No table, column or migration changes. The agenda is built on each server read of the Central from
data that already exists, and lives only in the response and the browser.

## Agenda (server → browser)

Declared in `packages/website/game/server/data/hub/agenda/types.ts`.

| Field          | Type           | Rule                                                                     |
| -------------- | -------------- | ------------------------------------------------------------------------ |
| `items`        | `AgendaItem[]` | At most 5, in the fixed urgency order (below). Empty when nothing pends. |
| `pendingCount` | `number`       | Items pending before the cut to 5. `items.length <= pendingCount`.       |

## AgendaItem

A union on `kind`. The card branches on `kind`, never on `type`.

| Field     | Type                   | Rule                                                                    |
| --------- | ---------------------- | ----------------------------------------------------------------------- |
| `type`    | `AgendaItemType`       | See the table of types.                                                 |
| `title`   | `string`               | One line, English.                                                      |
| `reason`  | `string`               | One line, English (FR-009: cut with an ellipsis where it does not fit). |
| `tone`    | `'urgent' \| 'normal'` | Urgent shows a red dot, normal an amber one.                            |
| `cta`     | `string`               | The link or button label.                                               |
| `kind`    | `'link'`               | A link item.                                                            |
| `to`      | `string`               | An address from `gamePaths` or `marketAddress`.                         |
| `feature` | `FeatureName \| null`  | The `feature_used` sent on click; `null` sends none.                    |

or, for the press conference:

| Field   | Type        | Rule                                                        |
| ------- | ----------- | ----------------------------------------------------------- |
| `kind`  | `'press'`   | Opens in place.                                             |
| `type`  | `'press'`   |                                                             |
| `press` | `PressView` | The pending question, answered in place with `answerPress`. |

## AgendaItemType

Declared in `packages/website/lib/analytics/eventProperties.ts`, so the events and the server
share one list.

`'first_game' | 'game' | 'press' | 'trades' | 'renewals' | 'draft' | 'roster_cut' | 'job'`

## Item rules, in order (FR-004, FR-005)

The order of `AGENDA_RULES` in `agendaRules.ts` is the urgency order. Each rule reads the snapshot
and returns one item or nothing.

| #   | Type                   | Source fields                                   | Shows when                                                                                                                                 | Title / reason                                               | CTA → destination                     | Tone                                | `feature`                 |
| --- | ---------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ | ------------------------------------- | ----------------------------------- | ------------------------- |
| 1   | `first_game` or `game` | `weekCard`, `draft`, `team`, `firstGamePending` | `weekCard.state` is `gameDay` or `inProgress`, `weekCard.game` not null, `draft` null or `complete`. `first_game` when `firstGamePending`. | research R4                                                  | Play or Resume → `gamePaths.game(id)` | urgent                              | `null`                    |
| 2   | `press`                | `press`                                         | `press.status === 'pending'`                                                                                                               | "Press conference" / "Expires when your next game is played" | Answer → in place                     | urgent                              | (none)                    |
| 3   | `trades`               | `tradeProposals`                                | `tradeProposals.count > 0`                                                                                                                 | as today                                                     | Market → `marketAddress('trades')`    | normal                              | `central.trade_proposals` |
| 4   | `renewals`             | `renewals`                                      | `renewals.leaving > 0`                                                                                                                     | as today                                                     | Renewals → `gamePaths.renewals`       | normal                              | `central.renewals`        |
| 5   | `draft`                | `draft`                                         | `draft.state` is `on_clock` or `waiting`                                                                                                   | as today                                                     | Draft → `gamePaths.draft`             | urgent when `on_clock`, else normal | `central.draft`           |
| 6   | `roster_cut`           | `draft.rosterOver`                              | `draft.rosterOver !== null`                                                                                                                | as today                                                     | Roster → `gamePaths.roster`           | normal                              | `central.roster_cut`      |
| 7   | `job`                  | `job`                                           | `job.status` is `pressure` or `hot_seat`                                                                                                   | as today                                                     | Job → `gamePaths.job`                 | urgent when `hot_seat`, else normal | `central.job`             |

"As today" is the text `buildDecisionRows` writes on `main` (`81a11366`). The builder input is
`AgendaSource`: `Pick<HubSnapshot, 'team' | 'weekCard' | 'press' | 'tradeProposals' | 'renewals' |
'draft' | 'job'> & { firstGamePending: boolean }`.

## Finished game (FR-007)

A fact read, not stored. True when at least one `games` row has `status = 'completed'`, belongs to a
season (`seasons.career_id`) of any career (`careers.user_id`) of the account, active or ended,
and one of its sides is the career's current team or a team with a `career_season_goals` row for
that career and season (research R5).

`readAgenda` sets `firstGamePending` to:

```
weekGamePlayable(snapshot)
  && snapshot.results.length === 0
  && !(await hasFinishedCareerGame(db, userId))
```

The query does not run when the first two are false.

## HubRead

`HubSnapshot & { agenda: Agenda }`, declared in `game/server/data/hub/types.ts`, returned by
`getHub`. The career context keeps `HubSnapshot` (research R6).

## Read id and the shown-reads registry (browser)

| Name         | Where                                             | Rule                                                                                                      |
| ------------ | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `readId`     | dashboard page → `DashboardScreen` → `HqPage`     | A new `crypto.randomUUID()` on every server render of `/play/dashboard`.                                  |
| `shownReads` | module `game/hooks/useFreshCentral/shownReads.ts` | The read ids the Central has shown in this tab. A read id is added one macrotask after it is first shown. |
| `restored`   | `useFreshCentral(readId)`                         | True when `readId` was already shown: the Central came back from history. Calls `router.refresh()` once.  |

## Card state (browser)

| State           | Where            | Rule                                                                                                      |
| --------------- | ---------------- | --------------------------------------------------------------------------------------------------------- |
| `answeredPress` | `AgendaCard`     | The press answered in place (question id and read id). Out of the counter while that read shows (FR-012). |
| `open`          | `AgendaPressRow` | Whether the press block is expanded.                                                                      |
| last week sent  | `useAgendaShown` | Sends `agenda_shown` on mount and on a week change, never on a same-week render (FR-017).                 |

## Events

See `contracts/events.md`.
