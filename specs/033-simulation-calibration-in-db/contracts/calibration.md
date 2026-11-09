# Contract: how a game gets its calibration

## For the engine

```ts
createMatchEngineInstance(gameId, home, away, { seed, calibration? })
createPlayGenerator(rng, ovrModifier?, calibration?)
```

- `calibration` defaults to `DEFAULT_CALIBRATION`. The engine never reads the database and never reads
  a moved group from `nfl.constants.ts`.
- The same seed with the same `calibration` gives the same game. Two games with different
  calibrations never affect each other: nothing is shared between them.

## For the league

```ts
loadSimulationCalibration(db): Promise<LoadedCalibration>
```

- One query reads all rows. A missing row, a row that fails its schema, or a failed read yields that
  group's default (the whole default on a failed read), and the group is listed in `fellBack`.
- The caller logs every `fellBack` group once per game start, then passes `calibration` to the engine
  and keeps it for the game's life.
- Called once per game: by `simulateInstantGame`, and by the background and live worker when it is
  created. Never called per play.

## For the owner

- Edit a group's `values` in Supabase Studio or with SQL. Games that start afterwards use it; games
  in progress do not.
- A wrong edit never stops a game: it plays with that group's default and the error log names the group.
