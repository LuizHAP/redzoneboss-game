---
description: 'Tasks for the fictional demo league for marketing screenshots'
---

# Tasks: A Fictional Demo League for Marketing Screenshots

**Input**: Design documents from `specs/057-fictional-league/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: the tests come first wherever they prove a behavior. That covers the real-mark check
with injected marks, the team-name helper in both leagues, the identity read, the demo script on
PGlite, and the commentary. The existing suites assert the real names and must pass without their
assertions being edited. That is the test that the real league is unchanged (US3).

**Rules for every task**:

- Run from `.worktrees/red-57`, and judge the gates by exit code through `rtk proxy`.
- The agent never starts the dev servers. The user runs their stack from this worktree for the
  checks in the running app.
- `yarn db:demo-league` and `yarn db:reset` change the local database that every checkout shares.
  Ask the user before each run.
- Keep comments to non-obvious whys, and change a component only on the lines that render a team
  name, a conference label, the final's name or the league's name (constitution I).
- Use paths relative to `packages/website/game` for the game, `packages/website` for the site and
  `packages/backend/src` for the backend, unless a task says otherwise.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**:
  - US1: a capture session shows only the fictional league;
  - US2: the site shows the game without blur;
  - US3: the game itself stays real.

---

## Phase 1: Setup (the lists the check needs)

- [x] T001 Build `packages/backend/src/db/demoLeague/data/athleteNames.txt` from the nflverse
      players table already downloaded with the user's ok. The download is at
      `<scratchpad>/nflverse-players/players.csv.gz`: 24,853 rows, 23,812 distinct `display_name`
      values.
  - Use a Python script kept in the scratchpad (`python3 -I`), passing the file as an argument.
  - Keep only `display_name`: trimmed, deduplicated and sorted.
  - Start the file with `#` lines: the source URL
    (`https://github.com/nflverse/nflverse-data/releases/download/players/players.csv.gz`), the
    date (2026-10-12), the row count, and "names only".
  - Check that no other column leaked: no digits, no dates.
- [x] T002 [P] Write two hand-made lists, each with `#` header lines saying what it holds:
  - `packages/backend/src/db/demoLeague/data/formerAthleteNames.txt`: about 60 well-known players
    from before the 1970s, such as Jim Brown, Johnny Unitas, Dick Butkus, Gale Sayers, Bart Starr,
    Joe Namath and Vince Lombardi's Packers stars. Add only names that are not already in
    `athleteNames.txt`.
  - `packages/backend/src/db/demoLeague/data/formerStadiumNames.txt`: the well-known former NFL
    stadiums, one name per line (Three Rivers Stadium, Riverfront Stadium, Giants Stadium, Texas
    Stadium, RFK Stadium, Candlestick Park, Veterans Stadium, the Kingdome, the Metrodome, the
    Silverdome, the Astrodome, the Orange Bowl, Shea Stadium, Cleveland Municipal Stadium, Mile
    High Stadium, Qualcomm/Jack Murphy Stadium, the Edward Jones Dome, the Georgia Dome, the
    Oakland Coliseum, the Los Angeles Memorial Coliseum, Tampa Stadium, Joe Robbie Stadium,
    Foxboro Stadium, Rich Stadium, Wrigley Field, Tiger Stadium, Fulton County Stadium, Busch
    Stadium, Kezar Stadium, Franklin Field, Yankee Stadium, the Polo Grounds, the Cotton Bowl, the
    Liberty Bowl and others).
  - After a `# distinctive words` header, list the words that identify a real stadium on their
    own: Arrowhead, Lambeau, Mile High, Superdome, Soldier, Gillette, Lucas Oil, MetLife, SoFi,
    Candlestick, Meadowlands, Coliseum, and the stadium sponsors' brands.

---

## Phase 2: Foundational (blocks every story)

**Purpose**: the league identity and the team-name helper. Every screen task and both leagues
depend on them ([contracts/leagueIdentity.md](contracts/leagueIdentity.md)).

- [x] T003 Add the `league_identity` table:
  - Write `packages/backend/src/db/schema/leagueIdentity.ts`, following `featureFlags.ts`. It has
    the columns of [data-model.md](data-model.md), with RLS enabled and a `select` policy for
    `anon` and `authenticated`. Add its line to `db/schema/schema.ts`.
  - Run `yarn db:generate` for the table's migration.
  - Run `yarn workspace @endzone/backend drizzle-kit generate --custom --name league_identity_row`
    for the row. It inserts the real values (`default`, NFL, NFL, AFC, NFC, American Football
    Conference, National Football Conference, Super Bowl), following
    `supabase/migrations/20261010012400_game_feature_flag.sql`.
  - Add a test in `packages/backend/src/db/leagueIdentityMigration.test.ts`: on PGlite built from
    the migrations, the row holds exactly the real values and `anon` can read it.
- [x] T004 [P] Write `packages/website/lib/leagueIdentity/readLeagueIdentity.test.ts` first, with a
      fake Supabase client. It covers:
  - a row mapped to the `LeagueIdentity` shape of the contract;
  - a read error, and a missing row, both giving the real identity;
  - the answer kept for 15 seconds, then read again.

  Run it and see it fail.

- [x] T005 Implement `packages/website/lib/leagueIdentity/types.ts`,
      `realLeagueIdentity.ts` (the migration's values) and `readLeagueIdentity.ts`, following
      `lib/gameAvailability.ts`, with a `forgetLeagueIdentity()` for tests. The T004 test passes.
- [x] T006 Wire the identity into the game:
  - `game/lib/leagueIdentity/leagueIdentityContext.tsx`: a context whose default value is the real
    identity, a `LeagueIdentityProvider`, and `useLeagueIdentity()`;
  - `game/components/gameShell/gameShell.tsx` takes a `leagueIdentity` prop and wraps the tree in
    the provider;
  - `app/jogar/layout.tsx` becomes async, awaits `readLeagueIdentity()` and passes the result;
  - `app/jogar/layout.test.ts`: mock the read, and keep the metadata test.

  The real default is what keeps every existing component test unchanged.

  **Done differently**: `GameShell` is unchanged. With `cacheComponents`, the read must follow
  request data and sit inside `Suspense`, so a server component,
  `components/gameLeagueIdentity/gameLeagueIdentity.tsx`, awaits `connection()` and the read and
  wraps the shell in the provider; the layout stays synchronous and puts it in a `Suspense`. Its
  test prerenders a child that reads the final's name.

- [x] T007 [P] Write `game/lib/teamNames/teamNames.test.ts` first, against the contract's table.
      `teamFullName`, `teamCityLine` and `teamResultName` must each work for a real team (Green
      Bay Packers) and for a city-only team (Green Bay, Green Bay), and for New England and New
      Jersey. Run it and see it fail.
- [x] T008 Implement `game/lib/teamNames/teamNames.ts`. The T007 test passes.

**Checkpoint**: the identity and the helper exist; no screen uses them yet.

---

## Phase 3: User Story 1 - A capture session shows only the fictional league (Priority: P1) 🎯 MVP

**Goal**: `yarn db:demo-league` loads the demo, and the marketing screens show no real mark
(FR-001 to FR-010).

**Independent Test**: quickstart steps 3 to 5.

### The demo league in the backend

- [x] T009 [P] [US1] Write `db/demoLeague/normalizeName.ts`, `soundex.ts` and their tests.
  - Normalizing a name: lowercase it, remove accents and punctuation, drop Jr, Sr and II to V, and
    collapse the spaces.
  - Soundex is the standard American code. Test it on Mahomes and Mahomez, which share a code, and
    on Patrick and Patrik, which share one too.
- [x] T010 [P] [US1] Write `db/demoLeague/readNameList.ts` and its test. It reads a `.txt` list
      relative to its own file, skips `#` lines and blank lines, and trims each name.
- [x] T011 [US1] Write `db/demoLeague/findRealMarks.test.ts` first, against
      [contracts/realMarkCheck.md](contracts/realMarkCheck.md), with `db/demoLeague/types.ts` for
      the shapes. Each of these is reported with its kind:
  - "Patrick Mahomes" and "Patrik Mahomez" as player names;
  - the Chiefs' pair (`#E31837`/`#FFB81C`) and its reverse (removed on 2026-10-12, see T014);
  - "Arrowhead Field";
  - the abbreviation `KC`;
  - the city name "Green Bay Packers";
  - two players with the same name.

  Feeding the real league (`seeds/data/teams.ts` and `stadiums.ts`) reports its marks. Run it and
  see it fail.

- [x] T012 [US1] Implement `db/demoLeague/findRealMarks.ts`, building the real-mark lists from
      `seeds/data/teams.ts`, `seeds/data/stadiums.ts` and the three `.txt` lists. The T011 tests
      pass.
- [x] T013 [US1] Write `db/demoLeague/demoNamePools.ts` and `db/demoLeague/demoPlayerNames.ts`,
      with `demoPlayerNames.test.ts` written first.
  - **The pools**: about 250 common American first names and about 450 common surnames. Neither
    pool shares a name with `firstNames` or `lastNames` in `seeds/data/players.ts`. Export those
    two lists if needed, without changing them.
  - **The generator**: seeded (`createRandomGenerator`). It takes the player ids in id order and
    redraws a name that is blocklisted, has a Soundex match, or is already taken.
  - **The tests**:
    - the same ids give the same names;
    - the 1,792 reference player ids get unique names;
    - `findRealMarks` reports no `athlete` or `duplicate` hit;
    - the pools share nothing with the real lists.
- [x] T014 [US1] Write `db/demoLeague/demoTeams.ts` with the 32 teams of
      [data-model.md](data-model.md) and `db/demoLeague/demoLeagueIdentity.ts` with the demo
      values.
  - **Colors**: choose them with `findRealMarks` in the loop. Use readable pairs with good
    contrast, no two demo teams alike, and nothing within distance 60 of a real pair.
  - **Test** `demoLeague.test.ts`: `findRealMarks` reports 0 hits on the whole demo league
    (SC-001).

  **Changed on 2026-10-12**: at the checkpoint the user chose to keep the real colors in the demo
  (spec, Clarifications). The 32 own pairs, the `colors` kind of the check and `colorDistance`
  were removed, and `applyDemoLeague` no longer touches the colors.

- [x] T015 [US1] Write `db/demoLeague/applyDemoLeague.test.ts` first, on `initTestDatabase()`
      (PGlite with the migrations). After `applyDemoLeague(db)`:
  - **Teams**: every team has its demo city, `name` equal to its city, its abbreviation, and its
    real colors (since 2026-10-12).
  - **Stadiums**: the demo names, and Anaheim for `stadium-lac`.
  - **Players**: all 1,792 have demo names.
  - **Seasons**: `season-2026` is named "2026 Redzone League Season".
  - **Identity**: `league_identity` holds the demo values.
  - **Flag**: the `game` flag is on.
  - **Unchanged**: ids and row counts, and a user's `favorite_team_id`.
  - **Again**: a second run changes nothing.
  - **Atomic**: a missing team id makes the run fail and leaves every row as it was.

  Run it and see it fail.

- [x] T016 [US1] Implement `db/demoLeague/applyDemoLeague.ts`: one transaction that updates by id
      from T013 and T014, under 150 lines. The T015 tests pass.
- [x] T017 [US1] Write `db/demoLeague/loadDemoLeague.ts`, following `db/localAccount/setUpLocalAccount.ts`:
  - it calls `loadEnvironment()` and `assertLocalServices()`, then `initDatabase()`,
    `applyDemoLeague` and `closeDatabase()`;
  - it prints the counts and the two reminders of
    [contracts/demoLeagueCommand.md](contracts/demoLeagueCommand.md).

  Add the scripts: `"db:demo-league": "tsx src/db/demoLeague/loadDemoLeague.ts"` in
  `packages/backend/package.json`, and `"db:demo-league": "yarn workspace @endzone/backend run
db:demo-league"` in the root `package.json`. Then check the guard (quickstart step 3):
  `DATABASE_URL=postgresql://postgres:x@db.example.com:5432/postgres yarn db:demo-league` exits 1
  with "Refusing to start". Record the output under this task.

  **Result (2026-10-12)**: exit 1, and the only output line is
  `Refusing to start: DATABASE_URL points to db.example.com, not to this machine. Set the local value in .env.development.local.`
  The shell's value wins over the env files, so nothing reached the local database.

- [x] T018 [P] [US1] In `controllers/scheduleController/scheduleController.ts`, around lines
      613/641, build the default season name from `league_identity.league_name`, with "NFL" when
      the row is missing. Add a test next to the controller's tests: real row "2027 NFL Season",
      demo row "2027 Redzone League Season".

  **Done as**: the default is a SQL expression in the season's insert, so the controller makes no
  extra query and `scheduleController.test.ts` is unchanged. The test is
  `createSeasonName.integration.test.ts` on PGlite: real row, demo row and no row.

  **Reverted on 2026-10-12**: the scope was narrowed to the Central (spec, Clarifications). The
  controller is back to `main` and the test was removed.

### The marketing screens

Each task changes only the listed lines. They use `teamFullName`, `teamCityLine` or
`teamResultName` for team names, and `useLeagueIdentity()` for conference, final and league names.
The line numbers are from the 2026-10-12 survey; confirm them before editing. Each task also checks
the touched files' tests and adds a city-only case where the screen shows a team name.

- [x] T019 [US1] **Franchise choice**:
  - `screens/franchiseScreen/franchiseScreen.tsx`: line 384 (full name), line 389 (the subtitle,
    from `leagueName` and `finalGameName`), lines 430-440 (headings from `conferenceFullNames`);
  - `components/franchise/teamCard.tsx`: line 72 (alt), lines 89 and 91 (conference label), lines
    97/99 (two-line: name, then `teamCityLine`);
  - `components/franchise/teamDetailsModal.tsx`: lines 106, 120 and 289 (full name), lines 127-130
    (conference label);
  - `components/franchise/franchiseFilters.tsx`: lines 23-26 (button labels from
    `conferenceNames`; the values stay the codes).

  **Reverted on 2026-10-12** (scope narrowed to the Central): the four franchise files and
  `franchiseScreen.test.tsx` are back to `main`, including the "Currently managing" fix of
  `e8dac98`.

- [x] T020 [US1] **The Central and the career bar**:
  - full names: `components/career/careerBar/careerBar.tsx:36`, `resultRow.tsx:19`,
    `upNext.tsx:20`, and the alt in `components/team/teamMark/teamMark.tsx:13`;
  - `components/hq/teamCard/teamCard.tsx`: lines 23/26 (two-line), lines 28 and 40 (conference
    and division);
  - `teamColumn.tsx`: lines 13/15 (two-line);
  - `resultLine.tsx`: lines 13-15 (`teamResultName`);
  - `hqContent.tsx:47` and `noGamesView.tsx:21` (conference label);
  - `lib/career/divisionPositionLabel.ts:9`: the conference label, passed in by its caller.

  **Done**: `divisionPositionLabel.ts` is unchanged; its caller `weekGameCard.tsx` passes the
  label. Tests: `hqContentDemoLeague.test.tsx` (game day, week result, no games),
  `careerBar.test.tsx` and `franchiseScreen.test.tsx` gained demo cases, with
  `__tests__/utils/renderInDemoLeague.tsx` for the demo identity and city-only fixtures. With the
  T019/T020 component changes reverted, the 6 demo cases fail and the real-league cases pass.

- [x] T021 [US1] **Mid-build checkpoint**, the first story working end to end. Ask the user to run
      their stack from `.worktrees/red-57`.
  - **Real league first**: open the franchise choice and the Central. They must read as on `main`
    (part of US3).
  - **Then the demo**: with the user's ok, run `yarn db:demo-league` and ask the user to restart
    the backend.
  - **Show the user**:
    - the franchise choice and the Central with the demo, as screenshots;
    - the demo's team table: cities, abbreviations, colors and stadiums;
    - a sample of the player names.
  - **Wait** for their answer before converting the other screens. Changes to names, colors or
    layout go into `demoTeams.ts` and `demoLeagueIdentity.ts` now.

  The demo stays loaded for the next tasks, unless the user prefers otherwise.

  **Run (2026-10-12)**: the user's stack from `.worktrees/red-57`; `supabase migration up` (user's
  choice) added `league_identity` and kept the season (week 3, 33 games). The user chose real
  colors for the demo (see T014).
  - Real league: the Central ("Packers beat the Browns 21–16", "NFC · North Division", "in NFC
    North") and the franchise choice ("Currently managing the Green Bay Packers", "American
    Football Conference", "AFC North") read as on `main`.
  - `yarn db:demo-league` (user's ok): teams 32, stadiums 32, players 1,792, seasons 1; the
    season reads "2026 Redzone League Season".
  - Demo: the Central and the franchise choice scanned for real nicknames, abbreviations,
    stadiums, NFL/AFC/NFC/Super Bowl: 0 hits each. One defect found and fixed with a test:
    "Currently managing the Green Bay" (`e8dac98`).
  - **The user's answer**: the game's league is real, and the fictional names exist only for the
    site's print of the Central. The other screens are not converted (T022–T028 dropped), and the
    franchise choice and the season name changes were reverted (T018, T019).

- [x] T022 [P] [US1] **Dropped on 2026-10-12** (outside the narrowed scope). **Roster**: `screens/rosterScreen/rosterScreen.tsx`, line 293 (alt) and
      line 311 (full name).
- [x] T023 [P] [US1] **Dropped on 2026-10-12** (outside the narrowed scope). **Schedule and playoff bracket**:
  - `screens/scheduleScreen/scheduleScreen.tsx`: line 62 (alt), line 77 (full name), lines 83-89
    (conference label);
  - `components/schedule/gameCard.tsx`: line 183 (full name), line 188 (conference label);
  - `components/schedule/playoffBracket.tsx`: lines 181 and 187 (from `conferenceNames`), line 270
    ("Super Bowl" from `finalGameName`), line 342 (full name);
  - `components/schedule/weekSelector.tsx:24` (`finalGameName`).
- [x] T024 [P] [US1] **Dropped on 2026-10-12** (outside the narrowed scope). **Standings**:
  - `screens/standingsScreen/standingsScreen.tsx`: lines 563 and 578 (full name), lines 176-179
    (labels);
  - `components/standings/teamStatistics.tsx`: line 196 (full name), line 199 (conference);
  - `leagueRankings.tsx`: line 279 (full name), lines 159, 176-192 and 282 (conference labels);
  - `playerPerformance.tsx:336, 401` (full name);
  - `divisionStandings.tsx:36, 104, 115` (conference);
  - `gameRecords.tsx:232/234, 282/284` (two-line).
- [x] T025 [P] [US1] **Dropped on 2026-10-12** (outside the narrowed scope). **Live game**:
  - full names:
    - `components/liveGameUi/tacticalPrompts.tsx:140`;
    - `coinTossModal.tsx:116, 138, 147, 191`;
    - `kickoffModal.tsx:113`;
    - `lib/gamePlay/engineActions.ts:143, 145`;
  - two-line: `scoreDisplay.tsx:213/216` and `teamDisplay.tsx:31/32`;
  - `weekScoreboard/weekScoreboard.tsx:181`: `{leagueShortName} - Week {n}`.
- [x] T026 [US1] **Dropped on 2026-10-12** (outside the narrowed scope). **Commentary**, test first in
      `components/liveGameUi/playByPlayCommentary.test.tsx`:
  - a play's text with `team-gb` and `team-min` shows the two names passed in;
  - an id that matches neither team stays as it is;
  - no real nickname appears when the names are city-only.

  Then in `playByPlayCommentary.tsx`, remove `TEAM_ID_TO_INFO` (lines 167-200) and the fallbacks
  (lines 209-210), and replace ids from the two teams. In `components/pauseModal/pauseModal.tsx`
  (lines 173-180), pass `teamFullName` of each team.

- [x] T027 [P] [US1] **Dropped on 2026-10-12** (outside the narrowed scope). In `screens/liveGameScreen/liveGameScreen.tsx` (lines 36-60), the fallback
      teams become neutral: Home and Away, HOM and AWY, with gray colors. Add or adjust its test so
      that no real nickname renders when the game cannot be loaded.
- [x] T028 [US1] **Dropped on 2026-10-12** (outside the narrowed scope). Walk the marketing screens on the user's stack with the demo loaded (quickstart
      step 5), including a live game played after the switch. Record each screen and the real
      marks found; the expected count is 0. Fix any leak in the same task.

**Checkpoint**: a capture session is ready.

---

## Phase 4: User Story 2 - The site shows the game without blur (Priority: P1)

**Goal**: a sharp Central replaces `public/centralPreview.webp` (FR-012).

**Independent Test**: quickstart step 6.

- [x] T029 [US2] Capture the preview on the user's stack, with the demo loaded and this branch's
      code running. The agent drives the browser with `playwright-cli` and the user signs in.
  1. Open `/jogar/dashboard` at 1440×1180 in dark mode. Hide the Next dev badge and the payroll
     block, as in RED-55's T011, with no blur.
  2. Check every visible text against the real-mark lists.
  3. Take the screenshot, then convert it to WebP at 1440×1180 into
     `packages/website/public/centralPreview.webp`.
  4. Zoom-check the header, the team card, the scores, the standings and the top players.
  5. Record the size, and confirm the image holds no email or other personal data.

  **Done (2026-10-12)**: the user's stack from `.worktrees/red-57`, the demo loaded, signed in with
  the local account. `/jogar/dashboard` at 1440×1180 in dark mode (the same state as RED-55's
  shot: week 3, 21–16 final, 15 games live), the Next dev badge and the payroll block hidden, no
  blur. The page text scanned against the real nicknames, abbreviations and stadiums and
  NFL/AFC/NFC/Super Bowl: 0 hits. `cwebp -q 88 -m 6`: 1440×1180, 68 KB (was 38.5 KB blurred).
  Zoomed crop of the score and the result line is sharp. No email or other personal data; the
  header shows only "Sign Out" and the theme menu. Commit `1807067`.

  **Updated (2026-10-12)**: the user saw the old helmet logo in the print. The game header now
  shows the site's `Wordmark` (its first word takes the text color, so it reads in the light
  theme too), and `public/logo.png`, used nowhere else, is gone; `gameHeader.test.tsx` gained a
  case that failed before. The season behind the capture was gone after the reset, so the print's
  top 57 px (the header, which holds no team data) were replaced by a dark-mode capture of the new
  header at 1440 px; the rest is the original demo capture. 68 KB.

  **Renamed (2026-10-12)**: the user's browser still showed the blurred preview on
  `localhost:3000`, with its cache off. Next's image cache (`.next/dev/cache/images`, 4 h) is
  keyed by the URL, and the entry for the width the browser asked had been made from the blurred
  file at 10:55. The file is now `public/hqPreview.webp`, so every cache, Vercel's included, sees
  a new URL. `previewSection.test.tsx` checks that the section points at that file and that it is
  a 1440×1180 WebP.

- [x] T030 [US2] Open the site's home page on the user's stack, at the port they use: the preview is
      sharp and in its place, with no layout change. Record it.

  **Done**: `localhost:3000/` serves `/_next/image?url=%2FcentralPreview.webp&w=1200&q=75`
  (1200×983), shown at 1198×981 in the same section, with `filter: none`. The screenshot of the
  section reads every name.

---

## Phase 5: User Story 3 - The game itself stays real (Priority: P1)

**Goal**: with the real league, every screen renders as before (FR-011).

**Independent Test**: the existing suites unchanged, and quickstart step 2.

- [x] T031 [US3] Check the diff. `git diff origin/main -- '*.test.ts' '*.test.tsx'` may only add
      city-only cases, the new tests, and the mocks needed by T006 and T026. It must not edit any
      assertion that checks a real name. Record the result.

  **Done**: 14 test files, 727 lines added, 0 removed. The only change to an existing test file
  is the mock in `app/jogar/layout.test.ts` (T006) and a city-only case in `careerBar.test.tsx`.

- [x] T032 [US3] With the user's ok, run `yarn db:reset`; the user restarts the backend.
  1. Walk the same screens with the real league (quickstart step 2).
  2. Compare them with `main`: team names, AFC/NFC, "Super Bowl", "NFL - Week" and the season
     name. Record the walk.
  3. Confirm the game flag is back off, as every reset leaves it.

  **Done (2026-10-12, scope narrowed to the Central)**: `yarn db:reset` with the user's ok. The
  database reads NFL/AFC/Super Bowl, "2026 NFL Season" at week 1, Packers, Jets, Chargers and
  1,792 players; the flag came back off, and was turned on again because the user had it on. The
  franchise choice reads "Choose your NFL team and begin your journey to the Super Bowl", AFC and
  NFC; the Central with the real league was checked before the demo (T021). The franchise files are
  identical to `main`.

---

## Phase 6: Polish and Hand-off

- [x] T033 [P] Write `docs/DEMO_LEAGUE.md`:
  - what the demo is, and the decision behind it: the game keeps the real league and the captures
    use the demo;
  - a capture session: load, restart, capture, review against the lists, `yarn db:reset`;
  - the plays recorded before the switch, and the shared local database;
  - how to refresh `athleteNames.txt` from nflverse, names only, asking before any download;
  - how to add a name to a list.

  Add it to the `docs/README.md` index.

- [x] T034 [P] In `CLAUDE.md`, under Database in Common Commands, add the line
      `yarn db:demo-league # Load the fictional demo league into the local database for the site's HQ print (yarn db:reset brings the real league back)`.
- [x] T035 Run the gates (quickstart step 1): `yarn install --immutable`, `yarn typecheck`,
      `yarn lint`, `yarn lint:arch`, `yarn prettier --check .`, `yarn build` and `yarn test`. Also
      check quickstart step 3: `git diff origin/main -- supabase/migrations` shows only the
      `league_identity` migrations, holding real values only. Record the counts.

  **Done (2026-10-12)**: install, typecheck, lint, lint:arch, `prettier --check .` and build exit 0. `yarn test`: backend 1,480 passed and 3 skipped (188 files), shared 937, website 1,016 (117
  files). The migrations diff is the `league_identity` table and its real row (plus drizzle's
  `meta/`), with no demo value; `db:check-migrations` exits 0.

- [x] T036 Self-review `git diff origin/main -M`:
  - a scope map under this task, each file mapped to its FR;
  - every hunk in a component maps to a name, label, final or league line;
  - no tool folders;
  - no data from the nflverse table beyond names;
  - comments only for non-obvious whys.

  **Done**: 76 files. No tool folder (`.playwright-cli/` and the scratchpad stay out). From the
  nflverse table only `display_name` is kept. One comment trimmed to its why (the schema). Every
  component hunk changes a team name or a conference label. Scope map:
  - FR-001, FR-002: `db/demoLeague/loadDemoLeague.ts`, `applyDemoLeague.ts` and its test, the
    `db:demo-league` scripts in both `package.json`.
  - FR-003, FR-004: `demoTeams.ts`, `types.ts`.
  - FR-005: `schema/leagueIdentity.ts`, `schema.ts`, the two `league_identity` migrations and
    `meta/`, `leagueIdentityMigration.test.ts`, `demoLeagueIdentity.ts`.
  - FR-006: `demoNamePools.ts`, `demoPlayerNames.ts` and its test, `data/demoFirstNames.txt`,
    `data/demoLastNames.txt`, the `export` of the two name lists in `seeds/data/players.ts`.
  - FR-007: `data/athleteNames.txt`, `data/formerAthleteNames.txt`, `readNameList.ts` and its test.
  - FR-008, SC-001, SC-006: `findRealMarks.ts` and its test, `readRealMarks.ts`,
    `athleteIndex.ts`, `normalizeName.ts`, `soundex.ts` and their tests,
    `data/formerStadiumNames.txt`, `demoLeague.test.ts`.
  - FR-009, FR-011: `lib/leagueIdentity/` (read, real values, types, test),
    `components/gameLeagueIdentity/`, `app/jogar/layout.tsx` and its test,
    `game/lib/leagueIdentity/leagueIdentityContext.tsx`, `game/lib/teamNames/`, the HQ components
    (`teamCard`, `hqContent`, `weekGameCard`, `teamColumn`, `resultLine`, `upNext`, `noGamesView`,
    `resultRow`), `careerBar.tsx`, `teamMark.tsx`, and the tests `hqContentDemoLeague.test.tsx`,
    `careerBar.test.tsx`, `__tests__/utils/renderInDemoLeague.tsx`.
  - FR-012: `public/hqPreview.webp` (renamed from `centralPreview.webp`),
    `components/previewSection/` and its new test, the game header and `components/wordmark/`.
  - FR-013: `docs/DEMO_LEAGUE.md`, `docs/README.md`, `CLAUDE.md`.
  - Records: `specs/057-fictional-league/`, and `specs/058-site-auto-deploy/tasks.md` (the first
    automatic publish, asked for when this issue started).

- [x] T037 Ask the user for the ok, then push and open the PR "RED-57: Liga fictícia de
      demonstração para os prints do marketing". The PR body holds:
  - what changed;
  - the decision (the game stays real);
  - the scope map;
  - the before and after preview.

  Watch the PR's CI.

- [x] T038 After the user merges, watch the `main` run and its automatic publish (RED-58): the
      "Publish site" job, the four `ok` lines, and the sharp preview on redzoneboss.com. Record it
      on the next branch, then run `/finish-issue RED-57`.

  **Done (2026-10-12)**: PR #22, titled "RED-57: Print nítido da Central no site, com uma liga
  fictícia só para a captura" after the scope narrowed, merged as `555259a` at 15:08 UTC. The
  `main` run passed every job; "Supabase Preview" passed (the `league_identity` migrations reached
  the real project) and "Publish site" ran 15:18:15–15:20:40 UTC. redzoneboss.com serves
  `/hqPreview.webp` (68,286 bytes) and the home page points at it. `/finish-issue`: no
  `LINEAR_API_KEY`, so the issue stays in Done; the worktree `.worktrees/red-57` stays until the
  user's dev servers stop running from it.

---

## Dependencies

- **Lists before the check**: T001 and T002 come before T012 and T013.
- **Identity and helper**: T003 → T005 → T006 (T004 before T005). T007 → T008.
- **Backend chain**: T009 and T010 → T011 → T012 → T013 → T014 → T015 → T016 → T017. T003 comes
  before T015, which needs the table.
- **Screens**: T006 and T008 come before T019 to T027. T019 and T020 come before the checkpoint
  (T021), and the checkpoint before T022 to T027.
- **Validation**: T028 needs T019 to T027. T029 and T030 need T028. T032 comes after T029, because
  the reset ends the demo session.
- **Hand-off**: T035 to T038 come last, in order.

## Parallel Opportunities

- T001 and T002; T004 and T007; T009 and T010; T018 at any time after T003.
- After the checkpoint, T022 to T025 and T027 touch different files.
- T033 and T034.

## Implementation Strategy

1. **Phases 1 and 2**: the identity and the helper, with no visible change.
2. **US1 up to the checkpoint**: the backend demo, the franchise choice and the Central, shown to
   the user (T021).
3. **The remaining screens, then the demo walk** (T028).
4. **US2**: capture the preview while the demo is loaded.
5. **US3**: reset, then walk the real league.
6. **Gates, self-review, then the PR** after the user's ok. After the merge, the automatic publish
   puts the new preview live.
