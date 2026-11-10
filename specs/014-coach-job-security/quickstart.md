# Quickstart: validate coach job security

Prerequisites: the repo installed in the worktree, `yarn db:start` and `yarn db:reset` done for the
manual check; the automated checks need no Docker.

1. **Rules**: `yarn workspace @endzone/league run test src/domains/job` passes (thresholds, trust
   clamps, win-never-lowers, dismissal rule, offer choice).
2. **Weekly close**: `yarn workspace @endzone/league run test src/services/job` passes, among them a
   career that loses every game being dismissed and one that wins every game staying, and advancing a
   week twice recording it once.
3. **Season simulation**: `jobSecurity.simulation.test.ts` passes: 8% to 25% of coaches dismissed,
   none before week 7, all values within 0-100.
4. **Screens**: `yarn workspace @endzone/website run test game/components/hq/jobBlock game/screens/jobScreen game/screens/firedScreen`
   passes.
5. **Whole gate**: `yarn typecheck`, `yarn lint`, `yarn test`, then `yarn ci:local <head>`.
6. **In the browser** (owner): open the Central after a week (the block shows three meters, the
   status and the goal), open "Job details", and with a career that loses every game, advance until
   the dismissal screen replaces the Central, then accept an offer and check the Central shows the
   new team. Compare with the canvas artboards `HqJob`, `Job`, `Fired` at 1440 and 400 px.
