# Research: A Fictional Demo League for Marketing Screenshots

Findings gathered on 2026-10-11 and 2026-10-12 for [plan.md](plan.md), from two read-only surveys
of this worktree and the decisions the user took in this session.

## R1. How the demo gets into the database, and out again

- **Decision**: `yarn db:demo-league` runs a backend script against the local database only. In
  one transaction it rewrites the existing rows in place, by id:
  - team cities, nicknames and abbreviations;
  - stadium names;
  - player names;
  - the season's name;
  - the league identity row (R3);
  - the `game` flag, turned on.

  The real league comes back with `yarn db:reset`. The script refuses any database that is not on
  this machine, through the existing `assertLocalServices`.

- **Rationale**:
  - **Season progress stays**: the Central is the site's preview, and it only looks like the game
    with a season under way (results, standings, the next game). A rewrite in place keeps the local
    season as it stands. A reset before the demo would leave the Central at week 1 with nothing
    played. The spec's edge case was amended to match.
  - **Every link stays attached**: ids do not change, so games, stats, the user's franchise
    (`users.favorite_team_id`) and team stats point to the same rows.
  - **Restore is a plain reset**: the real players' names exist exactly only in the reference-data
    migration. Regenerating them from today's generator code is not guaranteed to give the same
    names, so a reverse script could restore something slightly different. `yarn db:reset`
    rebuilds from the migrations and is exact (SC-003).
- **Alternatives considered**:
  - a migration: forbidden (FR-002), since migrations reach the real project;
  - reset first, then the demo: the Central shows an empty week 1;
  - a second local database chosen by an environment variable: two environments to keep in step,
    and the backend and the site both need restarting with the new variable;
  - a reverse script that restores from the repository's data: not exact for players (above).

## R2. Teams known only by their city

- **Decision**: in the demo, a team's nickname equals its city (`name = city`). One small helper
  module in the game, `game/lib/teamNames/teamNames.ts`, gives:
  - the full name: `city name`, or the city alone when the two are equal;
  - the city line for two-line layouts: hidden when it repeats the name;
  - a result phrase: "the Packers", or "Green Bay" without "the".

  The about 30 places that build `${city} ${name}` inline, the about 7 two-line layouts and
  `resultLine` ("X beat the Y") use it. The about 12 places that show the nickname alone need no
  change: they show the city.

- **Rationale**: no real team's nickname equals its city, so the real league renders exactly as
  today (FR-011), and the helper's tests prove both cases. The schema needs no change: `name` stays
  required and non-empty.
- **Alternatives considered**:
  - an empty nickname: blank cells in the dozen nickname-only places, a broken "beat the"
    sentence, and a schema minimum to work around;
  - an empty city: blank city-only labels (byes, the bracket cards), stray leading spaces, and the
    same schema problem.

## R3. Conference, league and final-game names

- **Decision**: a new one-row table, `league_identity`, created by a migration with the real
  values:

  | Column              | Real                         | Demo            |
  | ------------------- | ---------------------------- | --------------- |
  | `league_name`       | NFL                          | Redzone League  |
  | `league_short_name` | NFL                          | RZL             |
  | `afc_name`          | AFC                          | Red             |
  | `nfc_name`          | NFC                          | Blue            |
  | `afc_full_name`     | American Football Conference | Red Conference  |
  | `nfc_full_name`     | National Football Conference | Blue Conference |
  | `final_game_name`   | Super Bowl                   | Boss Bowl       |

  The demo script rewrites the row. The game's layout reads it on the server, through the
  site's public Supabase client and an anon read policy, as `lib/gameAvailability.ts` reads the
  game flag. The answer is cached for 15 seconds and handed to the game's components through a
  context. When it cannot be read, the real names are used.

- **Rationale**:
  - **The codes cannot change**: the conference codes stay `AFC`/`NFC` in the data. CHECK
    constraints and the shared types fix them, and the standings and playoff API keys use them.
  - **Only the labels change**: the label is what the screens show, so it is the only thing that
    changes.
  - **An explicit row beats a guess**: one row says which names the loaded league uses. Inferring
    "demo" from city-only teams would hide the rule in the code.
  - **The read already has a pattern**: reading through Supabase, like the flag, needs no new
    backend endpoint.
- **User choices (2026-10-12)**: Red and Blue (matching the colors the game already gives AFC and
  NFC, and the Redzone brand), Boss Bowl, Redzone League.
- **Alternatives considered**:
  - inferring the demo from city-only teams: implicit, as above;
  - an environment variable: a second switch besides the data, and a restart of the site;
  - a backend endpoint: more code, while the site already reads league-wide rows through
    Supabase.

## R4. The season's name

**Not built**: the scope was narrowed to the Central on 2026-10-12, and the default name in
`scheduleController.ts` stays "NFL". The demo script still renames the existing season.

- **Decision**: the demo script replaces `NFL` with `Redzone League` in every `seasons.name`
  ("2026 NFL Season" becomes "2026 Redzone League Season"). `POST /api/schedule/season` builds its
  default name from `league_identity.league_name` instead of the fixed "NFL".
- **Rationale**: the schedule shows `season.name` (`components/schedule/scheduleView.tsx:288`), and a
  season created during a capture session must not bring "NFL" back. The real names do not change.

## R5. Names fixed in the code on the marketing screens

**Narrowed on 2026-10-12**: only the Central's conference labels are built. The rest of this
section is kept as the record of what a later capture of the other screens would need.

- **Decision**:
  - **Commentary**: `playByPlayCommentary.tsx` drops `TEAM_ID_TO_INFO` and the Vikings/Packers
    fallbacks. Team ids in a play's text are replaced from the two teams of the game, which
    `pauseModal` already holds and now passes as display names.
  - **Final game**: "Super Bowl" in `weekSelector.tsx` and `playoffBracket.tsx` comes from
    `final_game_name`.
  - **Scoreboard**: "NFL - Week" in `weekScoreboard.tsx` comes from `league_short_name`.
  - **Conferences**: AFC/NFC labels and the franchise screen's "American Football Conference"
    come from the identity's conference names.
  - **Franchise screen subtitle**: "Choose your NFL team and begin your journey to the Super Bowl."
    is built from the identity.
  - **The live game's fallback** (`liveGameScreen.tsx`, used when the game cannot be loaded) shows
    neutral "Home" and "Away" teams instead of Eagles and Cowboys.
- **Rationale**: FR-009. With the real league, every one of these renders the same string as
  today, apart from the fallback, which only shows when loading fails.
- **Out of scope** (spec): profile, about, help, the tutorial and onboarding keep their copy.

## R6. The demo league's teams and stadiums

- **Decision**: the 32 teams keep their ids, conferences and divisions. Their cities are the real
  ones, except two teams that move to a neighboring city:
  - `team-nyj` becomes New Jersey;
  - `team-lac` becomes Orange County, with its stadium in Anaheim.

  Abbreviations are three letters from the city and match no real team's. The colors stay the real
  ones: the user chose it on 2026-10-12 (spec, Clarifications), after a set of 32 own pairs had
  been chosen and checked. Stadium names are fictional, drawn
  from local geography and nicknames, with no sponsor. The values are in
  [data-model.md](data-model.md).

- **Rationale**:
  - FR-003 and FR-004;
  - the user's choice of neighboring cities;
  - keeping conferences and divisions means the schedule, standings and playoff logic need no
    change.

## R7. The demo players' names

- **Decision**: a seeded generator gives every player a new first name and surname. It walks the
  players in id order and draws from two pools of common American given names and surnames kept in
  the repository. It rejects and redraws a name when any of these holds:
  - its normalized full name is on the athlete blocklist;
  - its first name and surname have the same Soundex codes as a blocklisted athlete's
    ("Patrik Mahomez" against "Patrick Mahomes");
  - another demo player already has it.

  The pools share no name with the real generator's lists in `seeds/data/players.ts`, which is
  where Mahomes, Kelce and CeeDee come from. Colleges, positions and attributes are not touched.

- **Rationale**:
  - FR-006;
  - **The pools cannot hold famous names**: they are common names and share nothing with the real
    generator's lists, so no first name or surname tied to one famous athlete can be drawn;
  - **Soundex catches sound-alike spellings**: Soundex on both parts catches misspellings that an
    exact match misses, and is cheap. Each blocklisted athlete adds one key to a set.
  - **The redraw stays cheap**: common names collide with the blocklist now and then. The pools
    give about 100,000 combinations for 1,792 players.
- **Alternatives considered**:
  - edit distance against 23,812 names: heavier, and it still misses "Mahomez"-style variants
    beyond a distance of 1;
  - a precomputed list of 1,792 names in the repository: the same check, a much larger file to
    review, and no gain.

## R8. The athlete blocklist

- **Decision**: `packages/backend/src/db/demoLeague/data/athleteNames.txt`, one name per line, with
  `#` header lines giving the source and the date.
  - **Source**: the nflverse players table (`players.csv.gz` from the `players` release of
    `nflverse/nflverse-data`), downloaded on 2026-10-12 with the user's ok. It has 24,853 rows and
    23,812 distinct `display_name` values, with rookie seasons from the 1970s to 2025.
  - **Only names are kept**: no ids, birth dates or other personal data.
  - **A supplement**, `formerAthleteNames.txt`, lists well-known players from before the 1970s
    that the table does not cover (Jim Brown, Johnny Unitas, Dick Butkus and others).
  - The refresh steps are in the demo league's docs.
- **Rationale**: FR-007 asks for current and well-known former athletes, kept in the repository so
  names can be added. The checks found every name tested (Patrick Mahomes, Travis Kelce, CeeDee
  Lamb, Vita Vea, Tom Brady, Jerry Rice, Joe Montana), except Jim Brown, hence the supplement.
- **Alternatives considered**: a short hand-written list of famous athletes, which misses
  coincidences with lesser-known players. The user preferred the full table.

## R9. The real-mark check

- **Decision**: `findRealMarks(demoLeague, realMarks)` is a pure function that returns every
  match. A Vitest test asserts it returns none for the demo league (SC-001). A second test injects
  "Patrick Mahomes" and asserts it is reported (SC-006). It compares:
  - **team names**: the city, the nickname and the full name against real nicknames and full
    names ("Packers", "Green Bay Packers");
  - **abbreviations**: against the 32 real ones;
  - **stadium names**: against the real current stadiums (`seeds/data/stadiums.ts`) and a list of
    well-known former ones. A name fails on a normalized match, or when it contains a real
    stadium's distinctive word ("Arrowhead", "Lambeau", "Mile High");
  - **player names**: the R7 rules.
- **Rationale**: FR-008 and FR-009 need a check that keeps working after the merge, not only a
  review of the screenshots.

## R10. The game's own copy of the chosen franchise

- **Finding**: nothing in the game reads `game_settings.selected_franchise_data`. The franchise
  comes from `GET /api/users/:userId/team`, which joins `users.favorite_team_id` with `teams` and
  `stadiums` (`userTeamController.ts:30-95`), and the demo rewrites those rows in place.
- **Decision**: no code. FR-010 holds because the screens read the renamed rows. The quickstart
  confirms it on the Central and the career bar.

## R11. The capture

- **Decision**: the capture repeats RED-55's method (`specs/055-site-seo/tasks.md`, T011):
  - `/jogar/dashboard` at 1440×1180 in dark mode;
  - the Next dev badge and the payroll block hidden;
  - saved as `packages/website/public/centralPreview.webp`.

  This time nothing is blurred.
  - **Whose stack**: the user's, running this branch's code (backend and site) on the demo
    database.
  - **Who does what**: the agent drives the browser and the user signs in. The agent never starts
    the dev servers.
  - **Review**: every visible text is checked against the real-mark lists before the shot.

- **Rationale**: FR-012. The image keeps its size and place, so the site's layout does not change.

## R12. Language

The game's interface is in English ("Standings", "Week 7", "Play-by-Play"), so the demo's names are
in English. The spec, the questions to the user and the issue stay in Portuguese where they were.
