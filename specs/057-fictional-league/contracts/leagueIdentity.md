# Contract: league identity and team names on screen

## Reading the identity

- `packages/website/lib/leagueIdentity/readLeagueIdentity.ts` reads the `league_identity` row
  through the site's public Supabase client, the same client and pattern as
  `lib/gameAvailability.ts`.
  - The answer is kept for 15 seconds.
  - A row that cannot be read gives the real identity, the values the migration inserts.
- `app/jogar/layout.tsx` awaits it and passes it to the game's shell. A provider exposes it to the
  game's client components.
- `useLeagueIdentity()` returns:

```ts
interface LeagueIdentity {
  leagueName: string; // "NFL" | "Redzone League"
  leagueShortName: string; // "NFL" | "RZL"
  conferenceNames: Record<'AFC' | 'NFC', string>; // "AFC" | "Red", "NFC" | "Blue"
  conferenceFullNames: Record<'AFC' | 'NFC', string>; // "American Football Conference" | "Red Conference"
  finalGameName: string; // "Super Bowl" | "Boss Bowl"
}
```

## Where each name shows

Since 2026-10-12 only the Central shows the demo (spec, Clarifications). Of the table below, only
the first two rows are built; the rest stay as they are on `main`.

| Today's text                                                     | Becomes                                                         |
| ---------------------------------------------------------------- | --------------------------------------------------------------- |
| A conference code shown raw (`AFC`, `NFC`)                       | `conferenceNames[code]`                                         |
| `AFC North`, `in AFC North`, `AFC · North Division`              | `conferenceNames[code]` + the division, in the same format      |
| "American Football Conference" (franchise screen)                | `conferenceFullNames[code]`                                     |
| "Super Bowl" (week selector, playoff bracket)                    | `finalGameName`                                                 |
| "NFL - Week {n}" (week scoreboard)                               | `{leagueShortName} - Week {n}`                                  |
| "Choose your NFL team and begin your journey to the Super Bowl." | built from `leagueName` and `finalGameName`                     |
| `season.name` (schedule)                                         | unchanged: the row itself carries the league name (research R4) |

- The colors stay as they are: AFC red and NFC blue.
- Filters, URL query values and API keys keep the codes.
- With the real identity, every text above renders exactly as before (FR-011).

## Team names (`game/lib/teamNames/teamNames.ts`)

| Function               | Real team (Green Bay, Packers) | Demo team (Green Bay, Green Bay) |
| ---------------------- | ------------------------------ | -------------------------------- |
| `teamFullName(team)`   | "Green Bay Packers"            | "Green Bay"                      |
| `teamCityLine(team)`   | "Green Bay"                    | `null` (the line is not drawn)   |
| `teamResultName(team)` | "the Packers"                  | "Green Bay"                      |

- `team` is any object with `city` and `name`.
- A team is city-only when `name === city`.
- Places that show `team.name` alone are unchanged: they show "Packers" for the real team and
  "Green Bay" for the demo team.

## Commentary (`playByPlayCommentary.tsx`) — not built (scope narrowed on 2026-10-12)

- **Props**: it receives the two teams' display names, built with `teamFullName` by
  `pauseModal`, and their ids.
- **Team ids in a play's text**: they are replaced only from those two teams. An id that matches
  neither stays as it is.
- **Removed**: the fixed nickname map and the Vikings/Packers fallbacks.
