# Contract: `yarn db:demo-league`

Loads the fictional demo league into the local database for a capture session. The real league
comes back with `yarn db:reset`.

## Invocation

```bash
yarn db:demo-league
```

- The root script runs `yarn workspace @endzone/backend run db:demo-league`, which runs
  `tsx src/db/demoLeague/loadDemoLeague.ts`.
- It takes no arguments.

## Preconditions

- `.env.development.local` points `DATABASE_URL` and `SUPABASE_URL` at this machine.
- The local database was built from the migrations (`yarn db:reset` at least once), so the 32 teams,
  32 stadiums, 1,792 players, the season and the `league_identity` row exist.

## Behavior

1. It loads the environment the way the backend does (`loadEnvironment`). It then refuses to run
   unless both URLs are local (`assertLocalServices`), with the same "Refusing to start" message.
2. In one transaction, by id:
   - `teams`: `city`, `name` (equal to the city) and `abbreviation`, from `demoTeams.ts`; the
     colors stay the real ones;
   - `stadiums`: `name`, and `city` where `demoTeams.ts` gives one;
   - `players`: `first_name` and `last_name`, from the seeded generator (data model, DemoPlayerName);
   - `seasons`: `NFL` becomes `Redzone League` in every `name`;
   - `league_identity`: the demo values;
   - `feature_flags`: `game` is enabled.
3. If any statement fails, nothing changes.
4. Running it again gives the same result.

## Output and exit codes

- On success it prints the counts (32 teams, the stadiums, 1,792 players, the seasons) and two
  reminders: "restart the backend", and "`yarn db:reset` brings the real league back".
- **Exit 0**: the demo is loaded.
- **Exit 1**:
  - a URL is not local;
  - the database cannot be reached;
  - an expected row is missing (for example a team id the data does not have), which also rolls
    back the transaction;
  - the generator ran out of names.

  The message names the cause.

## Guarantees

- No migration file is written, and nothing in `supabase/migrations` changes (FR-002).
- Row ids never change, so games, stats, plays, `users.favorite_team_id` and
  `game_settings.selected_franchise_id` keep pointing at the same rows.
- Plays recorded before the switch keep their stored text.
