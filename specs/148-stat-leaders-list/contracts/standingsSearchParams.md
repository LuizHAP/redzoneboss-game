# Contract: the Standings address

`/play/standings?tab=players&subTab=<category>`

`packages/website/game/navigation/standingsSearchParams.ts` gains one server param:

| Param    | Parser                                                  | Default        | Read by                                                                   |
| -------- | ------------------------------------------------------- | -------------- | ------------------------------------------------------------------------- |
| `subTab` | `parseAsStringLiteral(LEADER_CATEGORIES)` (twelve keys) | `passingYards` | `loadStandingsSearchParams`, so the page reads the category on the server |

- `subTab` was already in the address (client state of `PlayerPerformance`, so a reload kept the chip). It
  keeps its name and its values, so existing links and the player page's back link
  (`from=standings&category=<key>`, spec 110) keep working.
- An unknown value parses to the default, never to an error.
- Changing it reads the page again (`shallow: false`, with a transition), as `tab`, `week` and `team1`
  already do. It does not clear the other params.
- The other Standings tabs ignore it.

The twelve keys are `passingYards`, `passingTouchdowns`, `rushingYards`, `rushingTouchdowns`,
`receivingYards`, `receivingTouchdowns`, `tackles`, `sacks`, `interceptions`, `fieldGoalsMade`,
`extraPointsMade`, `puntYards` (the existing `LEADER_CATEGORIES`).

Player link of a row (unchanged, spec 110): `gamePaths.playerFromLeaders(playerId, category)` =
`/play/players/<id>?from=standings&category=<category>`.
