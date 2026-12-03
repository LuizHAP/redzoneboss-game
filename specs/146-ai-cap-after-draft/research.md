# Research: AI Teams Stay Under the Salary Cap After the Draft

All findings from 2026-12-03, on `main` at `9362f2d5`. Paths are under `packages/league/src/`.

## R0. Reproduce the failure

**Decision**: the failure is reproduced by a seeded replay that sets every AI team's payroll to the cap before each draft. Its cause is a veteran-minimum overage that RED-142 allows and that stays under contract into the next draft.

**How it was found**:

1. **Natural runs found nothing.** The multi-career test was run 6 times (4 passed; 2 hit the 300 s timeout because a `yarn test` ran in parallel). An unseeded probe ran 20 careers × 5 drafts, and a seeded probe ran 120 careers × 5 drafts. In about 940 draft completions with 31 AI teams each, no AI team was over the cap at any point, before or after a draft.
2. **The draw.** Every random draw of the offseason, the draft and the market is seeded from the career id, the year and the draft id (`domains/offseason/offseasonSeed.ts`, `services/runOffseason.ts`, `services/draft/createDraft.ts`, `services/market/runAiMarket.ts`). Those ids come from `uuid`'s `v4` (`services/career/startCareer.ts`, `services/draft/createDraft.ts`, `services/offseason/openNextSeason.ts`). Mocking `v4` with a seeded generator makes a whole career replayable from one number.
3. **Engine version is not the cause.** The failure appeared on the rename branch, which installs `@luizhap/redzoneboss-engine@1.0.2`, while `main` installs `endzone-engine@1.0.1`. The engine's diff from v1.0.1 to v1.0.2 only renames the package.
4. **Stress replay.** Before each draft, the probe raised the top salary of every AI team so that its payroll equals the cap. Over 8 seeded careers × 5 drafts, the test's current rule (payroll minus this draft's veteran-minimum newcomers) failed 92 times. Every failure was on a team that entered the draft already over the cap (`enteredOver > 0`). That overage was left by veteran-minimum signings from an earlier draft, which `planMinimumActive` (`domains/market/planMinimumActive/planMinimumActive.ts`, its second `best(...)`) allows over the cap. Their contracts run up to 4 years (`domains/market/askingContract/askingContract.ts`, `yearsFor`).
5. **The rule applied across seasons.** The same replay was run with every player the team signed at the veteran minimum, in any draft, still counted as an exception while he keeps that team and salary. It failed 0 times.
6. **Another suspected path.** In this path, RED-119's K and P step releases a team's own player to make room, and RED-142 re-signs him at the veteran minimum. He would not count as a newcomer, because his team did not change. The probe logged own re-signs, and none appeared in the stress replay. The new rule still covers this path (R1).

**Why natural runs rarely fail**: a team needs to be short of 46 active players with no cap space at one draft, and still over the cap at the next. With the real rosters this is rare, but the first failure (career 5, year 3, team-sea) shows it happens.

## R1. Fix the game or the test

**Decision**: fix the test's rule. The game is not changed.

**Rationale**: the owner's RED-142 decision (`specs/142-ai-minimum-active-roster/spec.md`, Clarifications, 2026-11-27) lets an AI team go over the cap only by signing free agents at the veteran minimum, and never by releasing anyone. A team that is still over the cap a year later is over only by those same players, because every other addition (rookies, market signings, K and P signings) is checked against the cap at the time. So the game keeps the owner's rule. The test checked that rule only within one draft.

**The rule, in full**: a player counts as a veteran-minimum signing of his team when, at some draft completion, he joined the team or got a new salary, and that salary is the veteran minimum. He stops counting when his team or his salary changes again. An AI team's payroll minus the salaries of its veteran-minimum signings must be at or under the cap. A team's own player re-signed at the veteran minimum counts, because his salary changed.

**Why the rule holds from one offseason and draft to the next**: name the part of the payroll that is not veteran-minimum signings the _base_.

- Rookies, market signings, and K and P signings each join only when the full payroll, base included, fits under the cap after them.
- Offseason renewals keep an AI player's salary (`domains/offseason/renewContract/renewContract.ts`); only the coach's renewals change one, and those pass the cap check of `validateRenewal`.
- Players leaving only lower the base.

So, across an offseason followed by a draft, the base never passes the cap. That is the sequence the multi-career test plays.

**What the rule does not cover: trades during a season.** `validateTrade` (`domains/trade/validateTrade/validateTrade.ts`) lets a team that is over the cap take a trade as long as its payroll does not rise. A team can therefore swap an exempt veteran-minimum player for a cheaper non-minimum one, and its base passes the cap with a legal roster. In the other direction, a veteran-minimum player traded to an AI team keeps his exemption there. The multi-career test plays no season and no trades, so neither case reaches it. A season-long cap check would need the trade rule as its reference, which is out of this issue's scope.

**Alternatives rejected**:

- _Cap cut_: release non-starters at the draft until the team is back under the cap. This contradicts RED-142's "no releases". It would also churn the same veteran-minimum players: release them, then sign others at the same price.
- _One-year contracts for signings over the cap_: this changes the game. It also does not close the gap, because a starter whose contract ends is renewed at the same salary (`renewContract`), so the overage can still carry.
- _Excuse every player at the veteran minimum salary_: this is too loose. Real-roster players on the veteran minimum from the start would hide real overages.

## R2. Make a failure replayable

**Decision**: the multi-career test mocks `uuid`'s `v4` with a seeded generator, `seededUuidForTest` (new, in `testing/`). Each run draws a run seed at random, or reads it from `CAREER_SEED` when set. Career `n` of the run seeds its ids from (run seed, n). Every failure line names the run seed, and the test prints the command that replays the run.

**Rationale**: the run stays as random as today, because a new seed is drawn per run. A failure can now be replayed exactly (User Story 2, FR-008). Mocking the id generator changes no product code. The pattern already exists (`services/job/employedOffer/offerEmployedJob.test.ts` mocks `v4`).

**Alternatives rejected**: seeding the test with fixed careers would stop finding new cases, which is how this bug was found. Recording the database state of a failure is heavy and cannot replay the years before it.

## R3. Where the rule lives and how it is proven

**Decision**: the rule lives in a pure helper, `testing/capOveragesForTest.ts`. It updates the set of veteran-minimum signings after a draft, and it returns the AI teams over the cap beyond them, with the amount. Both the multi-career test and a new integration test use it. The helper gets its own unit test, `testing/capOveragesForTest.test.ts`, and the integration test is `services/draft/capCarryOver.test.ts`.

- The unit test covers these cases: a carried veteran-minimum overage is accepted; an overage of a non-minimum player is flagged; an own player re-signed at the veteran minimum is accepted; a player whose salary rises loses the exception; and a player who changes team loses it on the old team.
- The integration test is FR-009's reproduction. It uses one seeded career with every AI payroll set to the cap before the first draft. It completes two drafts, checks that at least one AI team entered the second draft over the cap, and checks that the rule reports no overage.
- Revert check: make the helper count only the current draft's newcomers. Both new tests then fail, the integration one with the original message (`... is over the cap beyond its veteran-minimum newcomers`).

**Cost**: the integration test plays 1 career × 2 drafts, about 5 to 10 s. The multi-career test's extra work is one map per draft, well under SC-004's 10%.
