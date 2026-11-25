# Research: League leaders open the player page

## R1. How a leader row opens the page

- **Decision**: the row is a `next/link` `Link` with an `href`, replacing the `onPlayerClick` button
  `LeaderRow` had. `onPlayerClick` is removed from `PlayerPerformance` and `LeaderRow`.
- **Rationale**: FR-003 asks for a real link the browser can open in a new tab; a link is also what
  a screen reader announces as navigation. No screen passed `onPlayerClick`
  (`standingsScreen.tsx` renders `<PlayerPerformance leaders={leaders} />`), so the prop was dead.
  The row keeps the hover and focus classes the button had, as the artboard draws them.
- **Alternatives considered**: pass `onPlayerClick` with `router.push` from the Standings screen. It
  gives no new tab, no status-bar address and no link role.

## R2. How the player page knows where the coach came from

- **Decision**: the address carries it: `?from=standings&category=<key>`.
- **Rationale**: the spec's edge cases ask the origin and the back link to survive a reload; only the
  address does. It is also how RED-103 marks the news (`?from=news`).
- **Alternatives considered**: `document.referrer` or the browser history. A reload, a new tab or a
  shared link loses them, and the page is a Server Component that cannot read history.

## R3. Untrusted query values

- **Decision**: `from` other than `news` or `standings` (missing, unknown or repeated) counts as
  `direct` with the news back link, as today. A `category` that is not one of `STAT_CATEGORIES`'
  keys gives the leaders tab without `subTab`.
- **Rationale**: the values come from the address; the spec's edge case keeps the RED-103 rule for an
  unknown origin. Without `subTab`, the tab already falls back to passing yards
  (`parseAsString.withDefault('passingYards')`).
- **Alternatives considered**: pass any category through. The tab would show passing yards anyway,
  but the address would carry a value nothing reads.

## R4. Back to the same category

- **Decision**: `gamePaths.standingsLeadersOf(category)` builds
  `/play/standings?tab=players&subTab=<key>`, the query the tab reads (`tab` in `standingsScreen`,
  `subTab` in `PlayerPerformance`). `gamePaths.standingsLeaders` stays for "All league leaders →".
- **Rationale**: answered by the owner on 2026-11-25 (spec, Clarifications).
- **Alternatives considered**: always back to the tab's default category; rejected by the answer.

## R5. Measurement

- **Decision**: no new event. `player_page_viewed.source` gains `standings`; the catalog description
  and the `player_pages_by_source` chart description name the Standings.
- **Rationale**: the chart already breaks down by `source`, so the new origin shows as its own line.
- **Alternatives considered**: a `leader_clicked` event on the Standings. It would count the same
  thing twice.
