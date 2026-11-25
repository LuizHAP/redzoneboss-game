# Data Model: League leaders open the player page

No table, column or migration changes. The entities below live in the browser and in the page's
address.

## Player page origin (`PlayerPageOrigin`, `game/lib/players/types.ts`)

| Field            | Type                                | Rule                                                                       |
| ---------------- | ----------------------------------- | -------------------------------------------------------------------------- |
| `source`         | `'news' \| 'standings' \| 'direct'` | From `from` in the address; anything but `news` or `standings` is `direct` |
| `backLink.href`  | string                              | News: `/play/news`. Standings: the leaders tab, on the category when valid |
| `backLink.label` | string                              | `← League news` or `← League leaders`                                      |

Built by `playerPageOriginOf(query)` from the page's `searchParams` (`PlayerPageQuery`, a record of
`string | string[] | undefined`). The table of every case is in
[contracts/playerPageLinks.md](contracts/playerPageLinks.md).

## Leader row link

| Field      | Source                                                      |
| ---------- | ----------------------------------------------------------- |
| `playerId` | `StatLeader.playerId`, already in the leaders read          |
| `category` | the category on screen (`StatCategory`, the tab's `subTab`) |
| `href`     | `gamePaths.playerFromLeaders(playerId, category)`           |

The "Your player" row (`StatLeadersRead.userTeamPlayer[category]`) builds its link the same way.

## Analytics event

`player_page_viewed { source: 'news' | 'standings' | 'direct', position }`, sent once per page
view by `PlayerViewTracker`.
