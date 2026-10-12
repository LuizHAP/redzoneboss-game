# Data Model: A Fictional Demo League for Marketing Screenshots

## LeagueIdentity (new table `league_identity`, one row)

The names the screens show for the league, its conferences and its final game. It is created by
a migration with the real values. The demo script rewrites it in a local database only.

| Field               | Type           | Real value                   | Demo value      |
| ------------------- | -------------- | ---------------------------- | --------------- |
| `id`                | text, PK       | `default`                    | `default`       |
| `league_name`       | text, not null | NFL                          | Redzone League  |
| `league_short_name` | text, not null | NFL                          | RZL             |
| `afc_name`          | text, not null | AFC                          | Red             |
| `nfc_name`          | text, not null | NFC                          | Blue            |
| `afc_full_name`     | text, not null | American Football Conference | Red Conference  |
| `nfc_full_name`     | text, not null | National Football Conference | Blue Conference |
| `final_game_name`   | text, not null | Super Bowl                   | Boss Bowl       |
| `updated_at`        | text, not null | `now()::text`                | `now()::text`   |

- RLS is enabled with one read policy for `anon` and `authenticated`, as on `feature_flags`.
- Only the database owner writes the table.
- The conference codes in `teams.conference` stay `AFC` and `NFC`. This table only names them on
  screen.

## DemoTeam (repository data: `demoLeague/demoTeams.ts`)

Applied over `teams` and `stadiums` by id. Colors, conference, division and stadium capacity,
surface and roof are not changed: the demo keeps the real colors (spec, Clarifications
2026-10-12).

| Team id    | Real city     | Demo city     | Abbr. | Demo stadium       | Stadium city |
| ---------- | ------------- | ------------- | ----- | ------------------ | ------------ |
| `team-buf` | Buffalo       | Buffalo       | BFL   | Northshore Field   | (unchanged)  |
| `team-mia` | Miami         | Miami         | MIM   | Bayfront Stadium   | (unchanged)  |
| `team-nep` | New England   | New England   | NEN   | Colonial Field     | (unchanged)  |
| `team-nyj` | New York      | New Jersey    | NJE   | Garden State Field | (unchanged)  |
| `team-bal` | Baltimore     | Baltimore     | BLT   | Harborview Field   | (unchanged)  |
| `team-cin` | Cincinnati    | Cincinnati    | CNC   | Queen City Field   | (unchanged)  |
| `team-cle` | Cleveland     | Cleveland     | CLV   | Forest City Field  | (unchanged)  |
| `team-pit` | Pittsburgh    | Pittsburgh    | PGH   | Allegheny Field    | (unchanged)  |
| `team-hou` | Houston       | Houston       | HTX   | Bayou City Dome    | (unchanged)  |
| `team-ind` | Indianapolis  | Indianapolis  | IDY   | Crossroads Dome    | (unchanged)  |
| `team-jax` | Jacksonville  | Jacksonville  | JVL   | First Coast Field  | (unchanged)  |
| `team-ten` | Tennessee     | Tennessee     | TNS   | Cumberland Field   | (unchanged)  |
| `team-den` | Denver        | Denver        | DNV   | Front Range Field  | (unchanged)  |
| `team-kc`  | Kansas City   | Kansas City   | KCY   | Heartland Field    | (unchanged)  |
| `team-lv`  | Las Vegas     | Las Vegas     | LVG   | Silver State Dome  | (unchanged)  |
| `team-lac` | Los Angeles   | Orange County | ORA   | Coastline Stadium  | Anaheim      |
| `team-dal` | Dallas        | Dallas        | DLS   | Trinity Field      | (unchanged)  |
| `team-nyg` | New York      | New York      | NYC   | Hudson Field       | (unchanged)  |
| `team-phi` | Philadelphia  | Philadelphia  | PHL   | Schuylkill Field   | (unchanged)  |
| `team-was` | Washington    | Washington    | WDC   | Potomac Field      | (unchanged)  |
| `team-chi` | Chicago       | Chicago       | CHG   | Lakeside Field     | (unchanged)  |
| `team-det` | Detroit       | Detroit       | DTR   | Motor City Dome    | (unchanged)  |
| `team-gb`  | Green Bay     | Green Bay     | GBY   | Fox River Field    | (unchanged)  |
| `team-min` | Minnesota     | Minnesota     | MNS   | North Star Dome    | (unchanged)  |
| `team-atl` | Atlanta       | Atlanta       | ATN   | Peachtree Dome     | (unchanged)  |
| `team-car` | Carolina      | Carolina      | CRL   | Piedmont Field     | (unchanged)  |
| `team-no`  | New Orleans   | New Orleans   | NOL   | Crescent City Dome | (unchanged)  |
| `team-tb`  | Tampa Bay     | Tampa Bay     | TPA   | Suncoast Field     | (unchanged)  |
| `team-ari` | Arizona       | Arizona       | AZN   | Sonoran Dome       | (unchanged)  |
| `team-lar` | Los Angeles   | Los Angeles   | LAX   | Sunset Field       | (unchanged)  |
| `team-sf`  | San Francisco | San Francisco | SFO   | Presidio Field     | (unchanged)  |
| `team-sea` | Seattle       | Seattle       | STT   | Cascade Field      | (unchanged)  |

Rules (checked by the real-mark check, R9):

- `name` is set equal to the demo city, so the team has no nickname (R2).
- Abbreviations are unique and none equals a real team's abbreviation.
- No stadium name is a real stadium's name, current or well-known former. None contains a real
  stadium's distinctive word (Arrowhead, Lambeau, Mile High, Superdome, Soldier and the like) or a
  sponsor brand. Generic words such as Field, Dome, Park and Stadium are allowed.
- The two stadiums the real league shares (MetLife and SoFi each appear twice) get two distinct
  demo names.

## DemoPlayerName (generated, not stored)

| Field       | Rule                                         |
| ----------- | -------------------------------------------- |
| `playerId`  | an existing `players.id`, walked in id order |
| `firstName` | from the demo first-name pool                |
| `lastName`  | from the demo surname pool                   |

- The generator is seeded, so the same players get the same names on every run.
- **The pools**: common American given names and surnames. Neither pool shares a name with the
  real generator's lists (`seeds/data/players.ts`).
- **A drawn name is rejected and drawn again** when:
  - its normalized full name is on the athlete blocklist;
  - its first name and surname have the same Soundex codes as a blocklisted athlete;
  - another demo player already has it.
- **Normalizing a name**: lowercase it, remove accents and punctuation, drop the suffixes Jr, Sr
  and II to V, and collapse the spaces.
- **What stays**: the player's position, attributes, team, college and stats.

## AthleteBlocklist (repository files)

- `demoLeague/data/athleteNames.txt`: 23,812 distinct names from the nflverse players table,
  downloaded on 2026-10-12. One name per line, and `#` lines for the source and the date.
- `demoLeague/data/formerAthleteNames.txt`: well-known players from before the 1970s that the
  table lacks.
- Only names. No ids, birth dates or other personal data.

## RealMarks (built from repository data)

| List               | Source                                                                  |
| ------------------ | ----------------------------------------------------------------------- |
| Team nicknames     | `seeds/data/teams.ts` (`name`), plus full names (`city name`)           |
| Team abbreviations | `seeds/data/teams.ts`                                                   |
| Stadium names      | `seeds/data/stadiums.ts`, plus `demoLeague/data/formerStadiumNames.txt` |
| Athletes           | AthleteBlocklist                                                        |

## Capture session (local database states)

```text
real league ──yarn db:demo-league──▶ demo league ──yarn db:reset──▶ real league (fresh)
     ▲                                     │
     └──────── (backend restart after each switch) ────────┘
```

- **Real league**: any local database built from the migrations. The `game` flag is as the user
  left it.
- **Demo league**: the same rows, with demo names and identity, and the `game` flag on.
  Plays recorded before the switch keep their old text.
- **Running `yarn db:demo-league` again**: no effect, because every value is set by id.
