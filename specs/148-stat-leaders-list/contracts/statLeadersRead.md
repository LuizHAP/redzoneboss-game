# Contract: the stat leaders read

## League service

`packages/league/src/services/statLeaders/getStatLeaders.ts`

```ts
export async function getStatLeaders(
  db: Database,
  input: { seasonId: string; teamId: string; category: LeaderCategory }
): Promise<StatLeaders>;
```

Returns the shape in [data-model.md](../data-model.md): `{ category, rows, teams, ownPlayerId }`.

Guarantees (each has a test):

- `rows` is every season roster player with a stat row, `games_played >= 1` and either more than 0 of the
  stat or a position the category plays, ordered by the stat descending, the field goal attempts descending
  for `fieldGoalsMade`, then last name, first name, id. It is the whole list, with no limit.
- `rows[i].rank === i + 1`, except the one added row of an own player with no stat row, whose `rank` is
  `null` and which sits last.
- `ownPlayerId` names a row of `rows`, the first row of `teamId`'s players, or the added row, or is `null`.
- `teams` holds exactly the teams of `rows` that are not `null`, with `logoUrl`.
- It never throws for a category with no stat rows: `rows` is `[]`, `teams` is `{}` and `ownPlayerId` is
  `null` (the added own row is only for a list that has other rows).
- It reads only the season roster of `seasonId`'s career scope; a career's own roster and another career's
  do not mix.

`readCategoryLeaders(db, seasonId, category): Promise<LeaderEntry[]>` is the one list query
(`player_stats` joined to `rosterOf`, ordered in SQL; the column name comes from the fixed map in
`leaderCategories.ts`, never from input). `ownLeader` picks the coach's row from the list. `readOwnFallback`
reads the best own-position player of the team only when the list has none of the team.

## Website read

`packages/website/game/server/data/stats/getLeaders.ts`

```ts
export async function getLeaders(
  player: TeamPlayer,
  category: LeaderCategory
): Promise<StatLeadersRead | null>;
```

Calls `getStatLeaders` with `player.career.seasonId`, `player.teamId` and the category. Called by
`readStandingsTab` for the `players` tab with `search.subTab`. Server only (`server-only`).

## Removed from the old read

`getLeaders(player)` returned the top 10 of all twelve categories plus `userTeamPlayer`. Both go. Callers:
`readStandingsTab.ts`, `careerIsolation.test.ts`, `standingsAfterCleanup.test.ts`, `getLeaders.test.ts`.
