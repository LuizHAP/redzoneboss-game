# Contract: the tools command and the two committed files

`T/` is `packages/tools/src/`, `L/` is `packages/league/src/services/`.

## The command

```bash
yarn db:demo-match
```

Root `package.json` script `db:demo-match` runs `yarn workspace @endzone/tools run db:demo-match`,
which runs `tsx src/db/demoMatch/exportDemoMatch.ts`. No Docker, no `.env`: it builds a PGlite
database from `supabase/migrations` with `createTestDatabase()`, so it gives the same files on every
machine. It writes both files and prints their sizes.

Files of the command (`T/db/demoMatch/`):

| File                     | Does                                                                          |
| ------------------------ | ----------------------------------------------------------------------------- |
| `exportDemoMatch.ts`     | the entry: builds, writes the two files, prints the sizes                     |
| `buildDemoMatch.ts`      | `buildDemoMatch(db): Promise<{ teams: DemoTeamsFile; rosters: LiveRosters }>` |
| `buildDemoMatch.test.ts` | the output's shape, the city-only names, no real mark, no logo                |

`buildDemoMatch` finds the base season (`seasons` with no career, newest year), takes the colors of
`team-kc` and `team-phi` from `teams`, city, abbreviation and stadium from
`CITY_ONLY_TEAMS` (`@endzone/shared/constants/cityOnlyTeams`) and `demoTeams` (the fictional
stadiums of `T/db/demoLeague/demoTeams.ts`), and calls `buildDemoRosters`.

`buildDemoRosters(db, seasonId, home, away)` (`L/demoGame/buildDemoRosters.ts`):

```ts
interface DemoSide {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
}
function buildDemoRosters(
  db: Database,
  seasonId: string,
  home: DemoSide,
  away: DemoSide
): Promise<LiveRosters>;
```

It runs `loadWeekRosters(db, seasonId, [home.id, away.id])`, replaces the two team rows in
`rosters.teams` with copies carrying `name`, `city`, `abbreviation` and `logoUrl: null` from the
sides, runs `assignRosters` on a `createWorker` worker, and returns `rostersOf(worker)` with
`calibration` unset.

## The files

Both in `packages/website/game/server/demo/data/`, formatted by the command (`JSON.stringify` with
two spaces) and listed in `.prettierignore`.

- `demoTeams.json`: `DemoTeamsFile` (data-model section 3).
- `demoRosters.json`: `LiveRosters` (data-model section 4).

A regenerated file differs from the committed one only when the migrations' rosters, colors or
the city-only table changed. The command is the only writer; a hand edit is a mistake.

## Checks

- `buildDemoMatch.test.ts` (tools): `homeTeam.id` `team-kc`, `awayTeam.id` `team-phi`; each team's
  `name` equals its `city`; no `logoUrl`; no team's nickname, abbreviation or stadium name of
  `readRealMarks()` anywhere in either file's team and stadium fields or in `teamName`, `teamCity`,
  `teamAbbreviation` and the two `...TeamAbbreviation` fields; each squad has a quarterback in
  `starters`; the rosters pass `demoRostersSchema`.
- `G/server/demo/demoRosters.test.ts` (website): the committed file passes `demoRostersSchema`; its
  keys equal the keys `rostersOf` writes; a worker filled by `applyRosters` from it writes the same
  JSON back; the committed teams file's ids and abbreviations equal the rosters' (`KCY`, `PHL`).
