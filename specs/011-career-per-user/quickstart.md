# Quickstart: Checking Careers

`yarn test` covers the isolation (FR-012), the scoping of every entry point
([contracts/careerScope.md](contracts/careerScope.md)), the standings before and after the cleanup
(FR-015) and the `users` policy (FR-014). These checks need a real Postgres or the running game and
run once before the PR.

## 1. Two careers in the running game (SC-001, SC-003)

On the owner's stack (544xx) after `yarn db:reset` and the `game` flag on, with the owner's dev
server running from this worktree (never started by an agent). Two accounts: the local account and
a second one made through the local sign-up.

1. Account A chooses a franchise: the Central shows week 1 in under 3 s (SC-003).
2. Account B chooses the same franchise.
3. A plays its week-1 game live to the end, then advances the week (the rest is simulated).
4. B: Central, schedule, standings (every tab), roster and the week-1 game are as before: week 1,
   every game scheduled, 0-0 records, empty leaders.
5. B opens A's week-1 game address: "not found".
6. A leaves the team and chooses another franchise: a new career at week 1; A's first career rows
   are still in `careers` with status `ended`.

## 2. Four careers live at once through the pooler (FR-013, SC-002)

The spare Supabase with the pooler on, as in `specs/084-pooler-query-hang/quickstart.md` §1
(project `endzone-pooler-test`, ports 584xx, pooler user `postgres.pooler-dev`). With the
connection options read from `game/server/db/database.ts`:

1. start four careers (four users, four teams of the same week's different games, and once with two
   careers on the same team);
2. kick off and play the four week-1 live games at the same time, every snap to the final, through
   the league's live facade as the site calls it;
3. expected: every snap answers, no `deadlock detected`, no failed change; record p50/p95 per snap
   next to RED-84's single-game numbers (p50 24–28 ms, p95 47–55 ms).

## 3. Space per career (SC-004)

On the spare stack (or a throwaway local database), in one career: play or simulate every
regular-season week and advance each. Measure the rows and bytes the career's season owns
(`games`, `plays`, `decided_plays`, `team_game_stats`, `team_stats`, `player_stats`,
`career_players`) against an empty career: under 10 MB in all, and no plays left for games without
the career's team.

## 4. Clean up

```bash
supabase stop --workdir $S --no-backup
```

## Result

Recorded in tasks.md.
