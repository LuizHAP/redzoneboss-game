# Contract: The Agenda Card and the Central's Props

## Props down the Central

| Component         | File                                                                       | New or changed props                                                                            |
| ----------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `DashboardScreen` | `game/screens/dashboardScreen/dashboardScreen.tsx`, `types.ts`             | `agenda: Agenda \| null`, `readId: string`                                                      |
| `HqPage`          | `game/components/hq/hqPage/hqPage.tsx`, `types.ts`                         | `agenda: Agenda \| null`, `readId: string`                                                      |
| `HqContent`       | `game/components/hq/hqPage/components/hqContent/hqContent.tsx`, `types.ts` | `agenda: Agenda`, `readId: string`                                                              |
| `AgendaCard`      | `game/components/hq/agendaCard/agendaCard.tsx`, `types.ts` (new)           | `agenda: Agenda`, `week: number`, `readId: string`                                              |
| `AgendaLinkRow`   | `agendaCard/components/agendaLinkRow/agendaLinkRow.tsx` (new)              | `item: AgendaLinkItem`, `position: number`, `itemCount: number`                                 |
| `AgendaPressRow`  | `agendaCard/components/agendaPressRow/agendaPressRow.tsx` (new)            | `item: AgendaPressItem`, `position`, `itemCount`, `answered: boolean`, `onAnswered: () => void` |

`HqPage` renders `HqSkeleton` while `useFreshCentral(readId).restored` is true, and when `agenda` is
`null` it renders the Central with an empty agenda. `agenda` is `null` only when the page read no
hub, and then `HqNoSeason` or `HqError` shows instead.

## Layout (FR-001, FR-016)

`HqContent`, phone (one column, by `order`) and desktop (`lg`, two columns `1.5fr 1fr`):

| Order | Block           | Column (lg) |
| ----- | --------------- | ----------- |
| 1     | `AgendaCard`    | left        |
| 2     | `WeekGameCard`  | left        |
| 3     | `TeamCard`      | right       |
| 4     | `DivisionTable` | right       |

`HqSkeleton` mirrors it: left `order-1 h-64` (agenda) and `order-2 h-72` (week card), right as today.

## `AgendaCard`

- `<Card role="region" aria-labelledby=…>` with an `<h2>` "This week" and a pill: "N pending" (amber)
  where N is the items shown minus an answered press, or "All clear" (green) when N is 0.
- Empty (`agenda.items.length === 0` and no answered press kept): a green check and "Nothing
  pending. Advance the week." No list, no link.
- Otherwise a `<ul>` with one row per item in the given order, `AgendaPressRow` for `kind ===
'press'` and `AgendaLinkRow` for every other kind. The card never reads `item.type` to choose a
  row (FR-011).
- An answered press stays in its row, out of the counter, for as long as the read it was answered
  in is on screen (FR-012); the next read no longer lists it. A new read id (any new server read of
  the Central) forgets the answer. The press row is keyed by
  the question's id, so a new question opens closed.
- Rows pass `position` and `itemCount` counted over the pending rows (the pill's count): the
  answered press is left out.
- Calls `useAgendaShown({ agenda, week, readId })`.

## `AgendaLinkRow`

- `<li>` with a tone dot (`urgent` red, `normal` amber), the title and the reason, and a
  `next/link` to `item.to` labelled `item.cta` with an arrow.
- `min-h-[52px]` at every width. Phone: title and reason on two lines, each `truncate`. From `sm`:
  one `truncate` line "title · reason". The link is `min-h-11` on a phone (FR-009).
- On click: `trackEvent('agenda_item_opened', { item: item.type, position, item_count: itemCount })`,
  then `trackEvent('feature_used', { feature: item.feature })` when `item.feature !== null`.

## `AgendaPressRow`

- As RED-128's `PressDecisionRow`: a button "Answer" (unanswered) or "Hide"/"Show" (answered) that
  toggles `PressBlock` in place; `PressViewTracker` as today. Answered: title "Press conference
  answered", reason "Its effect is on the Job page".
- On an open while unanswered: one `agenda_item_opened` with `item: 'press'`.

## `useAgendaShown`

`game/components/hq/agendaCard/hooks/useAgendaShown.ts`

```ts
export function useAgendaShown(input: { agenda: Agenda; week: number; readId: string }): void;
```

Sends `agenda_shown` once per mount and once per later week change. Skips when
`wasShown(readId)` is true at effect time (a restored Central). See `contracts/events.md`.

## `useFreshCentral`

`game/hooks/useFreshCentral/useFreshCentral.ts`, with `shownReads.ts` beside it.

```ts
export function useFreshCentral(readId: string): { restored: boolean };
// shownReads.ts
export function wasShown(readId: string): boolean;
export function markShown(readId: string): void; // adds after one macrotask
```

- First time a read id is seen: `restored` false, the id is marked shown.
- A read id seen before: `restored` true and `router.refresh()` called once. A new read id ends it.
