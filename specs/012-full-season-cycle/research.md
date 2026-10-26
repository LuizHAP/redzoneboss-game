# Research: How the Season Works Today (mapped 2026-10-25)

## Season model

- `seasons` (`packages/database/src/schema/seasons.ts`): `id`, `year`, `careerId` (null = base), `name`,
  `status` (`upcoming | preseason | regular | playoffs | completed`), `currentWeek`, `totalWeeks` (18).
  `unique(career_id, year)`; partial unique `year` where `career_id is null`. No champion, no playoff marker.
- `team_stats` (same file): PK `(team_id, season_id)`; W/L/T, PF/PA, `divisionRank`/`conferenceRank` (never written).
- `games` (`schema/games.ts`): `seasonId`, `week`, status `scheduled | in_progress | completed | postponed`. No
  round or playoff column; playoffs recognised by week number only.
- `careers`: one active per user; no current-season pointer. Current season = newest `year` of the career
  (`verifyPlayer.ts:43-47`, `readActiveCareer.ts:15` order by `seasons.year desc limit 1`).
- `league_rules`: `regularSeasonWeeks` 18, `playoffWildCardsPerConference` 3; no season code reads them.
- `startCareer` (`league/src/services/career/startCareer.ts:18-51`): career, season (base year, `regular`, week 1),
  `copyBaseSchedule` (base games `week < 18`, `FIRST_PLAYOFF_WEEK = 18`), zeroed `team_stats`, all `players`
  copied into `career_players`.
- Base season 2026 (`supabase/migrations/20261009023329_current_season.sql`): 256 games, weeks 1–16, 16 per week,
  random pairings, no byes; week 17 empty. Generator `scheduleGenerator/scheduleHelper.ts:68-83` is random pairing.

## Playoffs

- `PlayoffService` (`league/src/services/season/playoffService.ts`): 7 seeds per conference (4 division winners,
  3 wild cards hard-coded in `playoffHelper.ts:75`), Wild Card only (2v7, 3v6, 4v5, higher seed hosts, date =
  now + 7 days), then status `playoffs`, week 18. No idempotency guard. Tiebreak `sortByRecord` = wins then point
  differential; `domains/standings/tiebreakerHelper.ts` unused there.
- Only caller: `website/game/server/actions/season/generatePlayoffs.ts` (development tools only), from the button
  in `components/schedule/playoffBracket.tsx`, which never renders (`scheduleScreen.tsx:135-141` passes no
  `seasonId`).
- Advance: `advanceWeek` action → `advanceSeasonWeek` (reveal, 409 if unfinished, recalculate stats,
  `SeasonManagementService.advanceWeek` = currentWeek + 1 with no `totalWeeks` check, `removeOtherGamesPlays`).
  Status never becomes `completed`.
- Displayed week = lowest week with an unfinished game, else highest + 1 (`domains/season/findCurrentWeek`).
  After week 16 the hub shows `noGames` (`buildWeekCard.ts:6`), `NoGamesView` titles by status, and no advance
  button: the player is stuck.
- UI assumes weeks 18/19/20/21 = Wild Card/Divisional/Conference/Super Bowl
  (`server/data/season/getPlayoffBracket.ts:9-20`, `components/schedule/weekSelector.tsx:23-26`); shared week
  schema caps at 22; `scheduleView.tsx:146` uses 21/17.

## Players, contracts, stats

- Development: `league/src/services/playerDevelopment/playerDevelopment.ts`; writers
  `processAllPlayersSeasonDevelopment(db, seasonId)` and `applyAgingEffects(db)` update the shared `players`
  table (all careers at once). The game uses only `calculatePotential`/`predictDevelopment`
  (`readPlayerDevelopment.ts`). Writers reached only from the old backend.
- `career_players`: `teamId`, `status`, `salary`, `contractYears`, `isStarter`, `depthChartPosition`; age,
  experience, rating live on `players`. No retirement anywhere (player status enum has no `retired`).
- `contractYears` on `players` and `career_players` (career read via `rosterOf`); never decremented.
- `player_stats` PK `(player_id, season_id)`, `player_id` → base `players.id`; `team_stats` per season.
  `finalizeGame` → `recordGameResult` and `recalculateSeasonStats` count every completed game, any week.
- Postseason overtime is supported by the engine but hard-coded off
  (`backgroundGameSimulationFacade.ts:1493`, `engine/src/matchEngine/matchEngine.ts:560,1251`).

## Simulation and weeks without a team game

- `decideWeekGames` plays the week's other games at kickoff; `revealWeekGames`/`revealWeekToEnd` finalize them.
- With no team game, HQ's advance simulates the week through `simulateGame` → `simulateGameQuick`, but only from
  the `weekDone` state, which needs a current or next team game.
- Fixed numbers: 18 (`copyBaseSchedule`, `playoffHelper`, `playoffService`, `getPlayoffBracket`), 17 (generator),
  22 (shared schema), 21/17 (`scheduleView`), quick weeks `[1,5,9,13,17]` (`weekSelector.tsx:108`).

## Tools and tests

- Dev actions: `createSeason` (returns the career's season), `resetSeason` (re-copies the base schedule),
  `generatePlayoffs`. Tests: `developmentSeasonTools.test.ts`, `generatePlayoffs.test.ts`, `advanceWeek.test.ts`,
  `playoffService.test.ts`, `seasonManagementService.test.ts`, `readCurrentWeek.test.ts`, `startCareer.test.ts`,
  `playoffBracket.test.tsx`, `useAdvanceToNextWeek/*.test.ts`.
- `DrizzleSeasonRepository.findByYear` ignores `careerId`; `readBaseSeason` always returns 2026.

# Phase 0 Decisions (2026-10-25)

The plan's Technical Context had no open item; the decisions below settle every design choice the
spec left to the plan ("exact rates live in the plan") and the traps the mapping above found.

## R1. Where a playoff game says it is one

- **Decision**: `games.playoff_round` (`wild_card | divisional | conference | super_bowl`, null in
  the regular season). Every reader (stats, bracket, week selector, events) reads it.
- **Rationale**: the week number cannot say it: the first career season's rounds are weeks 18–21
  and a generated season's 19–22. A column is also what the stats exclusion and `game_finished`
  need without a season lookup.
- **Alternatives**: infer from `week > totalWeeks` (breaks every reader that lacks the season, and
  repeats today's fixed-number bugs); a `playoff_games` side table (a join for every read).

## R2. Where the season's honors live

- **Decision**: per team per season in `team_stats`: `division_rank` (already there, now written
  when the regular season closes), new `playoff_seed` (1–7 or null) and `playoff_finish`
  (`wild_card | divisional | conference | super_bowl | champion`, the round the team lost in, or
  null when it missed the playoffs).
- **Rationale**: champion = `champion`; conference champions = `champion` and `super_bowl`;
  division winners = `division_rank = 1`. One row per team already exists for every season, the
  history keeps it (AS4.4), and `season_completed`'s `finish` reads the same row.
- **Alternatives**: `seasons.champion_team_id` + conference columns (no seeds, no finish per team,
  a second source of truth); a `season_honors` table (three kinds of rows that `team_stats` already
  keys).

## R3. Regular-season length of the first career season

- **Decision**: a data statement sets `total_weeks = 17` on the base 2026 season and on every career
  season copied from it; `startCareer` keeps copying `base.totalWeeks`; generated seasons get 18.
- **Rationale**: the base schedule fills weeks 1–16 and the spec makes week 17 an advance with no
  team game; with 18 the player would sit through two empty weeks and the Wild Card would land in
  week 19 for a season whose UI and data say 18.
- **Alternatives**: keep 18 (two dead advances); 16 (drops the empty week the spec keeps).

## R4. Seeding order and ties

- **Decision**: `StandingsCalculatorService.calculatePlayoffSeeds` decides seeds; its sort ends
  with a coin toss seeded from the season id and team id after win percentage and points for, so
  the standings screen and the seeds agree and no tie is decided by row order. Head-to-head reads
  regular-season games only. The old `sortByRecord` path in `playoffHelper` goes away.
- **Rationale**: AS1.3 asks for the tiebreakers the standings already use; the NFL's last step is
  a coin toss.
- **Alternatives**: keep `playoffHelper.sortByRecord` (wins and point differential, a different
  order from the standings screen); the full NFL tiebreaker ladder (strength of victory, common
  games: out of scope, the spec reuses what exists).

## R5. NFL schedule formula and home sides

- **Decision**: divisions indexed 0–3 per conference (East, North, South, West); for a year `y`:
  - intra-conference rotation `(y mod 3)` picks one of the three pairings of the four divisions;
  - inter-conference rotation: AFC division `i` plays NFC division `(i + y) mod 4`;
  - same-place games: the two same-conference divisions outside the intra pair, by last season's
    `division_rank` (a 4-cycle per place, oriented so each team hosts one);
  - seventeenth game: AFC division `i` vs NFC division `(i + y + 2) mod 4`, same place, hosted by
    the AFC in odd years and by the NFC in even years;
  - home sides in the rotation groups: in each 4×4 pairing team `a` hosts team `b` when
    `(rank(a) + rank(b) + y)` is even, which gives 2 home and 2 away to every team.
    Totals: 3 (division) + 2 + 2 + 1 + 0 or 1 = 8 or 9 home games.
- **Rationale**: the NFL's published formula (17 games: 6/4/4/2/1); every rotation is a perfect
  matching of divisions, so each pairing is symmetric; consecutive years differ (AS4.3).
- **Alternatives**: today's random pairing (`scheduleHelper`, no structure, no bye); copying the
  real league's next schedules (none exist past 2026 and they would not follow the career's
  standings).

## R6. Rating change in the offseason

- **Decision**: `ratingChange({ age, rating, ceiling, gamesPlayed }, random)`:
  - mean change by age: ≤ 22 `+3`, 23–25 `+2`, 26–27 `+1`, 28–29 `0`, 30–31 `−1`, 32–33 `−2`,
    34+ `−3`;
  - `+1` when the player is 27 or younger and played 8+ regular-season games; growth never passes
    the `calculatePotential` ceiling;
  - noise: a normal draw with standard deviation 2, rounded; result clamped to 1–99.
- **Bands asserted** (10,000 seeded draws over the real league's ages and ratings): mean change
  > 0 for ages ≤ 25 and < 0 for 30+; |mean| < 1.5 for 26–29; no rating outside 1–99; at least 5%
  > of players 30+ still improve (veterans can have a good year); set at 3% in the build, since the
  > ceiling, which drops with age, holds most veterans (4.8% improve over the seeded sample).
- **Rationale**: NFL aging curves put the prime around 26–30 (spec assumption); using the ceiling
  the roster screen already shows keeps what the player sees consistent with what happens.
- **Alternatives**: `processAllPlayersSeasonDevelopment` (writes the shared `players` table, one
  update per player, depends on stat impact that is undefined for linemen); no noise (every
  player of an age moves the same, a visible pattern).

## R7. Retirement

- **Decision**: chance by the new age: < 30 `0`; 30–31 `5%`; 32–33 `12%`; 34–35 `25%`; 36–37 `45%`;
  38+ `70%`; × 1.5 when rating < 65, × 0.5 when rating ≥ 85, capped at 95%. Kickers, punters and
  long snappers use their age minus 4.
- **Bands asserted** over the league for 5 seeded offseasons: nobody under 30 retires; the retirees'
  median age is between 31 and 36; 2%–8% of the league retires each year (about 3% with the real
  league's ages, whose rosters carry about 80 players); the rate rises with age bucket.
- **Rationale**: spec assumption (most retire between 30 and 36); low-rated veterans leave first.
- **Alternatives**: a fixed retirement age (every 36-year-old leaves at once); retirement by
  rating only (a 24-year-old backup could retire).

## R8. Rookies that replace retirees

- **Decision**: `generateRookie(retiree, random, names)`: same position and team, the retiree's
  jersey number, starter flag and depth slot; age 21–23; experience 0; rating from a normal draw
  (mean 58, standard deviation 6, clamped 45–75); height and weight the position's league median
  ± 2 in / ± 10 lb; college drawn from the colleges in the league; salary the game's rookie minimum
  (`SALARY_CAP.ROOKIE_MINIMUM`, $795,000); 4-year contract; name from the demo name pools, never a name already in the career. Built: the pools became a
  TypeScript module (`domains/offseason/rookieNames`) that the backend's demo league imports, since
  a `.txt` read with `fs` inside the Next deploy may not be bundled; rookies also keep the retiree's
  roster status (a practice-squad retiree's rookie joins the practice squad).
  The new `players` row has `career_id` set and `team_id` null; its team lives in
  `career_players`.
- **Rationale**: keeps every depth chart complete (edge case: the only kicker), keeps rookies
  below the veterans they replace on average, and keeps real names for real players only.
- **Alternatives**: promote a practice-squad player (none exist per position for every team); a
  draft (RED-17, out of scope).

## R9. Determinism

- **Decision**: one `createRandomGenerator` per job, seeded from a hash of `careerId` and the year
  (`offseason:<careerId>:<year>`, `schedule:<careerId>:<year>`); players and games processed in id
  order.
- **Rationale**: constitution IV; a reset or a retried request produces the same season; tests pin
  a seed and assert bands over many.

## R10. Finding each week's games

- **Decision**: build the 17-regular game multigraph; for bye weeks 5–14 add a "bye edge" between
  two teams that share a bye; each week takes a perfect matching found by randomized depth-first
  search on the remaining games (most constrained team first); on a dead end the generator
  restarts with the next draw, up to 200 restarts.
- **Bands asserted**: 200 consecutive seeds all produce schedules that pass `validateSchedule`;
  generation stays under 1 s per seed on the test machine.
- **Rationale**: removing a matching from a regular graph keeps it regular, so the search rarely
  backtracks; restarts cover the late-week odd cycles that can block a matching.
- **Alternatives**: an integer-programming solver (a new dependency for one feature); fixed
  hand-made templates (no variety between years).

## R11. Writing an offseason through the pooler

- **Decision**: every step is one statement over all career players (`update … from (values …)`
  or `insert … select`), inside one transaction; at most about ten statements per offseason.
- **Rationale**: Supavisor runs one query at a time per connection (memory: production game DB
  hang); 1,700 single-row updates would take seconds and hold the transaction.
