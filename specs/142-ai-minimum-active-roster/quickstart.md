# Quickstart: AI Teams Start the Season with a Full Active Roster

Run everything from `.worktrees/red-142`. Never start the site's dev server (it is already running;
find its port with `lsof -iTCP -sTCP:LISTEN` and check with `lsof -a -p <pid> -d cwd` which folder it
serves).

## 1. Automated checks

```bash
# The rule on one team at a time (pure, fast)
yarn workspace @endzone/league run test src/domains/market/planMinimumActive

# The step on a real database with crafted rosters
yarn workspace @endzone/league run test src/services/draft/fillMinimumActive.test.ts

# RED-119's tests, which share the pool mapping
yarn workspace @endzone/league run test src/domains/market/planRequiredPositions src/services/draft/fillRequiredPositions.test.ts src/domains/market/planAiSignings

# The reproduction: 12 careers x 5 consecutive offseasons (about 30 s alone before the change)
yarn workspace @endzone/league run test src/services/draft/requiredPositionsAfterDraft.test.ts

# Everything the change can reach (website tests run completeDraft too)
yarn test:league
yarn test
yarn typecheck
yarn lint
yarn prettier --check .
```

Expected: all green. On success the multi-offseason test may print, with `console.info`, the AI teams
left below 46 because no free agent asking the veteran minimum remained and their cap space was under
the cheapest ask (expected none: every undrafted prospect rated 55 or less asks the minimum). On a
failure it lists
`career <n> (<id>) year <n>: <team> has <n> active with <space> of cap space; the cheapest free agent asks <ask>`
or `... is over the cap beyond its veteran-minimum newcomers`, next to RED-119's K, P and limit lines.

Record the multi-offseason test's run time before (T001) and after (T011): SC-005 allows about 10%
more.

## 2. Revert check (constitution II, CLAUDE.md bug-fix policy)

Prove each test fails without its part of the fix, then restore it:

1. In `packages/league/src/services/draft/completeDraft.ts`, comment out the `fillMinimumActive(...)`
   call. Run `requiredPositionsAfterDraft.test.ts`: it MUST fail with teams below 46 that had room
   (the probe saw short teams in every offseason). Run `fillMinimumActive.test.ts`: it still passes
   (it calls the service directly); say so. Restore the call.
2. Break each branch of `planMinimumActive.ts` / `positionsByNeed.ts` in turn and run
   `planMinimumActive.test.ts` (and `fillMinimumActive.test.ts` where noted); each break MUST fail at
   least one named test:
   - skip the promotions;
   - fill to `minimumActive + 1` (the full-team guard);
   - sign by best overall anywhere, ignoring `positionsByNeed`;
   - put missing backups before missing starters;
   - measure the needs once instead of after each signing;
   - drop the reserve (`t` always 1);
   - ignore the cap (`askSalary <= space` removed);
   - drop the veteran-minimum path (a team nobody fits stays short);
   - let the veteran-minimum path take any ask (`askSalary <= minimumSalary` removed);
   - let the veteran-minimum path ignore `positionsByNeed` (best overall anywhere);
   - let a team sign all it needs before the next team (no rounds);
   - remove the sorts (teams by id, candidates by overall and id);
   - in `fillMinimumActive.ts`, stop skipping the coach's team (service test).
3. Restore everything, re-run section 1 and confirm green. `git diff --stat` shows only the files of
   the scope map in `plan.md`.

## 3. Manual steps

There is no screen change (spec FR-013, Design source: none), so there is nothing to check in the
Orca browser: the roster screens, the Market and the draft read the same rows and their layout and
copy do not change. The hole also needs a completed season and a draft to appear, and the 60
offseasons of the league test are the evidence.

Optional, against the local database only (never the real project), when a site serving this
worktree has completed a draft in some career: list the AI teams below 46 active.

```bash
psql "<DATABASE_URL from .env.development.local>" -c "
  select cp.team_id, count(*) filter (where cp.status = 'active') as active,
         sum(cp.salary) as payroll
  from career_players cp
  join careers c on c.id = cp.career_id and c.status = 'active'
  where cp.team_id is not null and cp.team_id <> c.team_id and cp.status <> 'retired'
  group by cp.team_id
  having count(*) filter (where cp.status = 'active') < 46;"
```

Expected after a draft completed with this change: no rows. The local database's current career was
started from different salaries (21 of 32 teams over the cap in its first season on 2026-11-27); its
over-cap AI teams reach 46 with free agents at the veteran minimum (1,125,000), so their payroll can
be over the cap (255,400,000) by those signings only (owner's answer of 2026-11-27, research R10).

## 4. Pull request notes

- Title `RED-142: Mercado: time da IA começa a temporada com elenco ativo pequeno` (the Linear title
  verbatim).
- Body per `.github/PULL_REQUEST_TEMPLATE.md`: What changed (the step, the files), How it was tested
  (sections 1 and 2 with the failing output of the revert check and the run times), Migrations: none.
- After pushing, `yarn ci:local` on the pushed head.
