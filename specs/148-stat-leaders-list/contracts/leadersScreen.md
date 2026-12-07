# Contract: the Players tab components

Paths are under `packages/website/game/`.

## PlayerPerformance

`components/standings/playerPerformance/playerPerformance.tsx`

```ts
interface PlayerPerformanceProps {
  leaders: StatLeadersRead | null;
  isLoading?: boolean;
}
```

Unchanged name and props. Renders the "Stat leaders" block: the chips (unchanged look), the meta text
"All players this season" in place of "Top 10 this season", and `LeadersList`. A chip sets `subTab` with
`shallow: false` inside a transition; while it is pending the list is `aria-busy` and dimmed. The chips'
pressed state follows the address; the list and its label follow `leaders.category`. Empty `rows`: "No
players found for this category". `leaders === null`: "No stat data available". Loading: the spinner.

## LeadersList

`components/standings/playerPerformance/components/leadersList/leadersList.tsx`

```ts
interface LeadersListProps {
  leaders: StatLeadersRead;
  category: StatCategoryOption;
}
```

- A wrapper (relative) holds a scrolling region and the bar. The region has a fixed height (the artboards'
  value per breakpoint), `role="region"`, `aria-label="<label> leaders, all players"`, `tabIndex={0}`,
  `overflow-y: auto`, and is keyed by the category so a category change starts at the top.
- Inside, an `<ol>` of `LeaderRow` for every row, then a spacer one row tall.
- The row of `ownPlayerId` is the only one with `isOwn`. `useRowOutOfView` observes it.
- The bar (`PinnedLeader`) renders only while the hook says `true`.

## LeaderRow and LeaderRowLink

`.../components/leaderRow/leaderRow.tsx`, `leaderRowLink.tsx`

```ts
interface LeaderRowProps {
  entry: LeaderEntry;
  team: LeaderTeam | null;
  category: StatCategoryOption;
  isOwn: boolean;
  href: string;
}
```

A row (60 px on a phone, 56 px from 640 px up, see research.md R5): rank (a dash when `rank` is null), `PlayerPhoto` (`sm`, `fallback="initials"`), `TeamMark`
(`logoUrl`, falls back to the badge), the name (truncated before it pushes the value), the "Your player"
chip when `isOwn`, a sub line `position · abbreviation · N games`, the value and `x.x/game` in every
category. The whole row is one `next/link` to `href`, with the `isOwn` highlight (`bg-primary/10`).
`LeaderRowLink` is the link and its cells; `LeaderRow` wraps it in an `<li>` and `PinnedLeader` in a `<div>`.

## PinnedLeader

`.../components/pinnedLeader/pinnedLeader.tsx`

Same props as `LeaderRow`. A `<div>` at the wrapper's bottom, `absolute`, one row plus its 2 px border tall, with a top border and
the highlight. `aria-hidden="true"` on the div and `tabIndex={-1}` on its link: a screen reader and the
keyboard see the one real row; a click or tap still opens the player's page.

## PlayerPhoto (roster, extended)

`components/roster/playerPhoto/playerPhoto.tsx`, `types.ts`

```ts
interface PlayerPhotoProps {
  player: { firstName: string; lastName: string; number: number; photoUrl?: string | null };
  size?: 'sm' | 'lg';
  fallback?: 'number' | 'initials'; // new, default 'number'
  className?: string;
}
```

With `fallback="initials"` the no-photo and broken-photo state shows the first letters of the first and last
name in the same circle. The default keeps the roster as it is.

## useRowOutOfView

`hooks/useRowOutOfView/useRowOutOfView.ts`

```ts
function useRowOutOfView(
  scroller: HTMLElement | null,
  row: HTMLElement | null,
  bottomInsetPx: number // the bar height, 62 on a phone and 58 above
): boolean | null;
```

Observes `row` with an `IntersectionObserver` rooted on `scroller` and a bottom root margin of
`-bottomInsetPx`. Returns `null` until the first report, then `true` when the row's place has no part in
that area (above, below or under the bar) and `false` otherwise. Disconnects on unmount and when either
element changes. With no `row` (no own player) it returns `false`.

## Events

None added. The row click is `player_page_viewed` (`source: standings`), already counted.
