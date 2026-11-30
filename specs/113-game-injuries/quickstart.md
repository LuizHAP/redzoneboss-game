# Quickstart: Injuries in Games

How to check RED-113 once it is built. Automated checks first, then the manual scenarios in the Orca
browser, run by the owner so they can watch. Commands are literal and run from the worktree root,
`/Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-113`.

## Before you start

1. The worktree has its own dependencies and env files. When `node_modules` is missing:

   ```bash
   yarn install
   ```

2. This feature ships a migration (the `injuries` table and `decided_plays.injuries`). The owner
   rebuilds the local database once, then restarts the site's dev server:

   ```bash
   yarn db:reset
   ```

   `yarn db:reset` turns the game's flag off again; switch it on:

   ```bash
   psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "update feature_flags set enabled = true where key = 'game'"
   ```

   (Use the `DATABASE_URL` from `.env.development.local` if its port differs.)

3. Never start a dev server. Find the one serving this worktree:

   ```bash
   lsof -iTCP -sTCP:LISTEN -n -P | grep node
   lsof -a -p <pid> -d cwd
   ```

   The scenarios say `http://localhost:3000`. Use the worktree's port when it is not 3000.

## Automated checks

Targeted files while building:

```bash
yarn workspace @endzone/engine run test src/injuries
yarn workspace @endzone/engine run test src/__tests__/injuryRealism.test.ts
yarn workspace @endzone/database run test src/schema/injuries
yarn workspace @endzone/league run test src/repositories/injury
yarn workspace @endzone/league run test src/services/injury
yarn workspace @endzone/league run test src/services/backgroundGameSimulation
yarn workspace @endzone/league run test src/services/instantGame
yarn workspace @endzone/league run test src/services/season/advanceSeasonWeek.test.ts
yarn workspace @endzone/league run test src/services/roster
yarn workspace @endzone/league run test src/domains/news
yarn workspace @endzone/league run test src/domains/hub/lineupStrength
yarn workspace @endzone/league run test src/services/news/injuryNews.simulation.test.ts
yarn workspace @endzone/website run test game/components/roster
yarn workspace @endzone/website run test game/screens/rosterScreen
yarn workspace @endzone/website run test game/components/liveGameUi
yarn workspace @endzone/website run test game/lib/gamePlay
yarn workspace @endzone/website run test game/screens/newsScreen
yarn workspace @endzone/website run test lib/analytics
```

The seeded band tests (200 games) take a few minutes; run them alone and with a long timeout. The
base-season snapshot must not change:

```bash
yarn workspace @endzone/league run test src/services/backgroundGameSimulation/seededLiveGame.test.ts
```

Before the pull request, the full suites and the gates:

```bash
yarn test
yarn typecheck
yarn lint
yarn prettier --check .
yarn workspace @endzone/tools run db:check-migrations
```

## Manual scenarios in the Orca browser

Sign in at `http://localhost:3000/play` with the local account. Choose a team and start a career.

An injury is drawn at random (about 1.1 per team per game), so most games of a week hold one. Use a
fresh career and play weeks until the Roster shows an "Out" chip; the fast way to a known case is the
SQL under "Seed an injury" below.

### 1. A player is hurt in the live game (US1, US2 scenario 4)

1. Open the Central and start the week's game. Play it (Sim to End is fine, or call plays).
2. In the play-by-play, look for a row with a red dot and the "Injury" chip: "{Name} is hurt ({injury})
   and will not return." The game does not pause and asks nothing.
3. The hurt player appears in no later play of that game, and a backup takes his place on the field.
4. Reload the page mid-game, if you can stop before the end: the injury row is still in its place.

Expected: one line per injury, no popup, no choice, the game plays on.

### 2. The Roster marks him (US2)

1. Open `http://localhost:3000/play/roster` after the game.
2. In the list, the hurt player's row has a red chip, "Out · {n} wks" (or "Out · season"), next to his
   status. Switch to the grid: the card shows the same chip.
3. Open him: the modal has an "Injury" section with the injury, "Weeks left" and "Expected back"
   (a week number, or "Next season").
4. Resize the window to a phone width (390 px): the chip and the section hold.

Expected: matches "Roster · lesões", "Roster · jogador lesionado" and the phone board.

### 3. The weeks come down, once (US1, US2 scenario 3)

1. Advance the week from the Central. Open the Roster: each injury shows one week fewer. A healed
   player has no chip.
2. Press the Central's advance button again for the same week (or reload and repeat): the weeks do not
   move twice.
3. Look at the schedule: a hurt player does not play the next weeks (his team's box score names the
   backup).

### 4. Injured reserve (US3)

1. Open a healthy active player: "Place on IR" is not offered.
2. Open a hurt player (any open injury): "Place on IR" is offered with "Injured for {n} more weeks: Place
   on IR is available." Place him. The active count drops by one; he is in the Injured Reserve tab with
   his weeks left.
3. Try "Activate" on him at once: the modal shows "Can't activate yet: {n} weeks left on the injury." (or
   "{n} more weeks on IR.") and nothing changes.
4. After his injury heals and 4 weeks have passed since the placement, "Activate" works and he is active.
5. A player that was on IR before this release (no injury) activates as before.

### 5. The news (US4)

1. Advance the week. Open `http://localhost:3000/play/news`.
2. A story of type "Injury" names the player, his team, the injury and the weeks, and the name links to
   his page. Starters of your team appear for any number of weeks; other teams' appear for 4 weeks or
   more, or a QB.
3. Open the "Injuries" filter chip: only those stories.
4. Advance again: the old stories are not written twice.

### 6. The Central (US5)

1. With your starting QB hurt, open the Central: the matchup's lineup strength is the one with the backup.
   (Compare with the number before the injury.)

### Seed an injury

For scenarios 2 to 6 without waiting for a draw, insert an injury for a player of your team (the
career, season, game, player and team ids come from the same database):

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "insert into injuries (id, career_id, season_id, game_id, player_id, team_id, week, name, season_ending, weeks_out, weeks_left, counted_week, status, starter) select gen_random_uuid()::text, c.id, s.id, g.id, cp.player_id, c.team_id, g.week, 'hamstring', false, 5, 5, g.week, 'open', true from careers c join seasons s on s.career_id = c.id join career_players cp on cp.career_id = c.id and cp.team_id = c.team_id join games g on g.season_id = s.id and (g.home_team_id = c.team_id or g.away_team_id = c.team_id) where g.status = 'completed' and cp.status = 'active' limit 1"
```

(It needs one completed game of the career. Replace `limit 1` with a `where cp.player_id = '<id>'` clause
to choose the player.)

## Record

For each scenario, note pass or fail and what was seen. A failure with the spec's expectation named is
a bug; a difference from the boards is a prototype gap to fix or to list with the owner.
