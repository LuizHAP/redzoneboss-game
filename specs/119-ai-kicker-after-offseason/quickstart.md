# Quickstart: AI Teams Always Have a Kicker and a Punter After the Offseason

Run everything from `.worktrees/red-119`. Never start the site's dev server (it is already running; find
its port with `lsof -iTCP -sTCP:LISTEN` and check with `lsof -a -p <pid> -d cwd` that it serves this
worktree).

## 1. Automated checks

```bash
# The rule on one team at a time (pure, fast)
yarn workspace @endzone/league run test src/domains/market/planRequiredPositions

# The step on a real database with crafted rosters
yarn workspace @endzone/league run test src/services/draft/fillRequiredPositions.test.ts

# The reproduction: 12 careers x 5 consecutive offseasons (about 30 s alone, 70 s inside the full league suite)
yarn workspace @endzone/league run test src/services/draft/requiredPositionsAfterDraft.test.ts

# The fast forward's offseason and draft
yarn workspace @endzone/league run test src/services/fastForward/fastForwardWeek/fastForwardAfterStart.test.ts

# Everything the change can reach
yarn workspace @endzone/league run test
yarn test
yarn typecheck
yarn lint
yarn prettier --check .
```

Expected: all green. The multi-offseason test prints nothing on success; on a failure it lists
`career <n> year <n>: <team> has no active <K|P>`.

## 2. Revert check (constitution II, CLAUDE.md bug-fix policy)

Prove each test fails without the fix, then restore it:

1. In `services/draft/completeDraft.ts`, comment out the `fillRequiredPositions(...)` call.
2. Run `requiredPositionsAfterDraft.test.ts`: it MUST fail with the original symptom (a team without an
   active K or P). Record the failing teams in the pull request.
3. Run `fillRequiredPositions.test.ts` and `fastForwardAfterStart.test.ts`: the tests that cover the
   rule MUST fail too (the fast forward one may pass for a lucky seed; say so if it does).
4. Restore the call. Then break each branch of `planRequiredPositions.ts` in turn (skip the promotion,
   skip the free agent, skip the release, ignore the cap) and run its test file: each break MUST fail at
   least one named test.
5. Re-run everything in section 1 and confirm green. `git diff` shows only the files of the scope map in
   `plan.md`.

## 3. Manual steps in the Orca browser

The change has no screen, so the browser shows the effect through the existing screens and the local
database. Local database only (`yarn db:start`, `.env.development.local`); never the real project.

1. Open the Orca browser at the site's address (`http://localhost:3000/play`, or the port found above)
   and sign in with the local account. Make sure the game flag is on (see CLAUDE.md, "The game's release
   flag").
2. Start or open a career and play or fast forward through a whole season to its end, then start the
   next season. In the Draft screen, complete the draft: either pick for the coach's team or use the
   screen's simulate action (both end in the same step).
3. Check the AI teams from a terminal (the browser has no all-teams roster view):

   ```bash
   psql "$DATABASE_URL" -c "
     select t.team_id, bool_or(p.position = 'K') as has_k, bool_or(p.position = 'P') as has_p
     from (select distinct team_id from career_players
           where career_id = '<career id>' and team_id is not null) t
     join career_players cp on cp.career_id = '<career id>' and cp.team_id = t.team_id and cp.status = 'active'
     join players p on p.id = cp.player_id
     group by t.team_id
     having not (bool_or(p.position = 'K') and bool_or(p.position = 'P'));"
   ```

   Expected: no rows, except the coach's own team when the coach has not signed a K or P (the Market
   check keeps refusing week 1 in that case, which is the existing behaviour). The career id is in
   `select id from careers where status = 'active'`.

4. In the browser, open the Roster screen for the coach's team and the Market: nothing changes in
   layout or copy. Open the next game's opponent in the Central and play week 1 with the game's
   simulate action: a field goal and a punt in the play-by-play are taken by a K and a P of the
   opponent, not by an outfield player.
5. Take one screenshot of the draft completed and one of week 1's box score for the pull request.
   Restart nothing; do not run `yarn db:reset` in a worktree that shares the database with another
   stack without telling the owner.

## 4. Pull request notes

- Title `RED-119: Mercado: time da IA fica sem kicker depois da offseason` (the Linear title verbatim).
- Body per `.github/PULL_REQUEST_TEMPLATE.md`: What changed (the step, the files), How it was tested
  (sections 1 and 2, with the failing output of the revert check), Migrations: none.
- After pushing, `yarn ci:local` on the pushed head.
