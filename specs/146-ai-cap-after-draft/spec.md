# Feature Specification: AI Teams Stay Under the Salary Cap After the Draft

**Linear**: RED-146 (https://linear.app/redzonegame/issue/RED-146/time-da-ia-as-vezes-fica-acima-do-teto-salarial-depois-do-draft)

**Feature Branch**: `lpansarini/red-146-time-da-ia-as-vezes-fica-acima-do-teto`

**Created**: 2026-12-03

**Status**: Draft

**Player notes**: none

**Input**: User description: "RED-146: Time da IA às vezes fica acima do teto salarial depois do draft. Now and then, after an offseason's draft, an AI team ends over the salary cap beyond what its veteran-minimum signings allow. The multi-career test caught it once (`career 5 (...) year 3: team-sea is over the cap beyond its veteran-minimum newcomers`) and passed on the run before, so it depends on the career's draw. Make it reproducible first, then fix the AI's roster and cap step after the draft; the bug-fix test must fail on that seed without the fix."

## Original Issue

**RED-146: Time da IA às vezes fica acima do teto salarial depois do draft**

Project: none · Labels: Bug · Milestone: none · Priority: Medium · no comments.

> De vez em quando, depois do draft de uma offseason, um time da IA termina acima do teto salarial, além do que os contratos de veteranos no mínimo permitem. Apareceu no teste que roda várias carreiras aleatórias, sem relação com a mudança que estava sendo enviada:
>
> ```
> career 5 (...) year 3: team-sea is over the cap beyond its veteran-minimum newcomers
> ```
>
> O mesmo teste passou na execução anterior, então o problema depende do sorteio da carreira.
>
> **O que se espera**
>
> Depois de cada draft, todo time da IA fica dentro do teto, como o teste exige.
>
> Agent notes
>
> - Test: `packages/league/src/services/draft/requiredPositionsAfterDraft.test.ts:111` ("always hold an active kicker and punter and 46 active players within the roster limits and the cap"). It plays unseeded careers, so the failure is intermittent; it blocked a pre-push on 2026-12-03 (branch `chore/rename-redzoneboss-game`).
> - Make it reproducible first (seed the career or record the failing state), then fix the AI's roster/cap step after the draft. The bug-fix test must fail on that seed without the fix.

## Clarifications

### Session 2026-12-03 (decided unattended, owner to confirm)

The owner asked for the recommended option at every decision point.

- Q: The plan's replay (research R0) found the cause: an AI team that RED-142 let go over the cap with veteran-minimum signings in one draft can still be over the cap at the next draft, because those players stay under contract. The test only excuses the veteran-minimum signings of the current draft, so it flags the carried overage. Is the game or the test wrong? → A: The test. The game follows the owner's RED-142 rule: an AI team may be over the cap only through players it signed at the veteran minimum, and it never releases anyone for it. The test must apply the same rule across seasons: a team may be over the cap by the salaries of the players it signed at the veteran minimum, in this draft or an earlier one, while they keep that contract. Releasing players to get back under the cap (a "cap cut") was the other option. It was not taken because RED-142's owner decision forbids releases for this (FR-003, FR-009).

## Design source

None. This is a logic-only bug fix: no screen is added or changed.

## Findings in the code

Read on 2026-12-03. Paths are under `packages/league/src/`.

- **The rule the test holds.** After each draft, for every AI team, the test sums the salaries of every player under contract with it and subtracts the salaries of the players who joined it during this draft at exactly the veteran minimum salary (`rules.veteranMinimumSalary`). That sum must not exceed `rules.salaryCap`. The exception comes from RED-142 (`specs/142-ai-minimum-active-roster`, FR-006): to reach 46 active players, an AI team may go over the cap, but only by signing free agents whose asking salary is the veteran minimum.
- **The steps that touch an AI payroll during the draft's completion** (`services/draft/completeDraft.ts`), in order:
  1. The AI picks in `runDraftPicks`. A rookie is taken only when his slot salary fits the team's cap space (`services/draft/runDraftPicks.ts`).
  2. Undrafted prospects join the free agent pool at the veteran minimum.
  3. `runAiMarket` signs only players whose ask fits the team's space (`domains/market/planAiSignings/planAiSignings.ts`).
  4. `trimTeams` releases players down to the roster limits.
  5. `fillRequiredPositions` (RED-119) gives every AI team an active K and P. When the ask does not fit, it releases a non-starter whose salary makes room (`domains/market/planRequiredPositions/planRequiredPositions.ts`).
  6. `fillMinimumActive` (RED-142) brings every AI team to 46 active players. It signs within the cap first, then at the veteran minimum even over the cap (`domains/market/planMinimumActive/planMinimumActive.ts`).
- **Each step checks the cap on its own.** No step looks at the payroll after all of them have run, and no step brings a team back under the cap once it is over.
- **Where the draw comes from.** The draft, the market and the offseason seed their random draws from the career id and the season ids (`domains/offseason/offseasonSeed.ts`). The test creates new careers on every run, and their ids are new random UUIDs. So every run plays different careers, and a failing career cannot be replayed from the test's message alone.
- **How rare it is.** On 2026-12-03 the test was run 6 times on `main` (4 passed, 2 hit the 300 s timeout because the machine was busy). A probe then ran 20 more careers × 5 offseasons and logged every AI team that entered or left a draft over the cap. Together that is about 340 draft completions with 31 AI teams each, and none showed a team over the cap at any point. The failure is rarer than 1 in 340 draft completions. Finding it takes a larger replay with recorded seeds, which is the plan's first research task.
- **The cause (plan research R0, confirmed).** A player signed at the veteran minimum while his team is over the cap keeps his contract, which can run up to 4 years (`domains/market/askingContract/askingContract.ts`, `yearsFor`). At the next draft he is no longer a newcomer, so the test counts his salary against the cap, and a team still over the cap fails. A replay that set every AI payroll to the cap before each draft (8 seeded careers × 5 drafts) failed 92 times under the test's current rule, every time on a team that entered the draft already over the cap. Under the RED-142 rule applied across seasons it failed 0 times. In natural careers the cap rarely runs that tight, which is why the failure is so rare.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Every AI team is within the cap after each draft (Priority: P1)

A player runs several seasons of the career. After each offseason's draft, no other team pays more than the salary cap allows. The only exception is the one RED-142 already allows: players signed at the veteran minimum so the team can field 46 active players. The league stays fair, and the cap means the same thing for the AI as for the coach.

**Why this priority**: it is the bug. The multi-career test that guards the AI rosters fails at random and blocks pushes, and a cap check that flags legal rosters hides the real overages it exists to catch.

**Independent Test**: build a team that carries veteran-minimum signings from one draft into the next while still over the cap, and check it against the cap rule; build another whose overage is not made of veteran-minimum signings, and check that the rule flags it.

**Acceptance Scenarios**:

1. **Given** an AI team over the cap only by veteran-minimum signings it made in an earlier draft and still holds, **When** the next draft completes, **Then** the cap check accepts it.
2. **Given** the same team, **When** the cap check counts only this draft's veteran-minimum newcomers (the fix reverted), **Then** it fails with the original message (`... is over the cap beyond its veteran-minimum newcomers`).
3. **Given** an AI team over the cap by a player not signed at the veteran minimum, **When** the cap check runs, **Then** it flags the team.
4. **Given** many careers and consecutive offseasons, including ones where every AI payroll starts each draft at the cap, **When** each draft completes, **Then** no AI team is over the cap beyond its veteran-minimum signings.

---

### User Story 2 - A failing career can be replayed (Priority: P1)

When the multi-career test fails, its message names what is needed to replay the failure: the career's seed (or the state it started from), the year and the team. A developer can run that one case again and get the same result.

**Why this priority**: the issue asks for it first. Without it, the bug-fix test cannot prove it fails without the fix (constitution II), and the next intermittent failure of this test will be just as hard to chase.

**Independent Test**: force a failure in the test (for example by lowering the cap in a test run) and check that its message gives a seed or state that, replayed, fails the same way.

**Acceptance Scenarios**:

1. **Given** a failing run of the multi-career test, **When** a developer reads the failure, **Then** it names the seed or state, the year and the team.
2. **Given** that seed, **When** the case is replayed twice, **Then** both replays give the same rosters and payrolls.

---

### Edge Cases

- **Team over the cap before the draft**: a team can enter a draft already over the cap, through a veteran-minimum overage left from an earlier draft or for another reason the plan's replay finds. What the draft must do with such a team is part of the root cause (see Assumptions).
- **Releases that make room**: RED-119's K and P step may release a non-starter to make room. The released salary must leave the payroll, so the team does not pay both.
- **The coach's team** is never checked or changed by this rule. The coach answers for the coach's own cap in the Market.
- **Rookie contracts**: drafted rookies are paid their slot salary, which is not the veteran minimum, so they never count as an exception.
- **Practice squad players** count in the payroll whatever their status. Moving one up does not change the payroll.
- **Players on injured reserve** count in the payroll.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: After every draft completion, every team other than the coach's MUST have a payroll at or under the salary cap, not counting the players it signed at the veteran minimum salary, the exception RED-142 allows to reach 46 active players (FR-003 says how long a signing counts). This holds whether the coach picked in the draft or the draft was completed automatically.
- **FR-002**: Before any fix, the failure MUST be reproduced from a fixed starting point: a seeded career, or a recorded roster state that one draft completion turns into the failure. The root cause MUST be named in the plan's research, with the step of the draft's completion that causes it.
- **FR-003**: The fix MUST NOT add an exception beyond RED-142's veteran-minimum one. Since the cause is an overage RED-142 allows carrying into a later draft (Clarifications), the fix is in the test's rule, not in the game: an AI team's payroll, minus the salaries of the players it signed at the veteran minimum salary (in this draft or an earlier one) and still holds on that contract, MUST be at or under the cap. A player stops counting as an exception when his team or salary changes. A team's own player re-signed at the veteran minimum counts as such a signing. The game's draft completion is not changed.
- **FR-004**: The fix MUST keep RED-119 and RED-142: after every draft completion, every AI team has an active K and P, at least 46 active players unless no free agent asking the veteran minimum is left, at most 53 active players and at most 16 on the practice squad.
- **FR-005**: The same career, the same year and the same starting rosters MUST give the same result, as today.
- **FR-006**: The coach's team MUST NOT be changed by this fix.
- **FR-007**: Careers already past the draft are not repaired. An AI team already over the cap in a season in progress keeps its roster until its next draft completion. No data fix, no migration.
- **FR-008**: The multi-career test MUST report enough to replay any failure it finds (User Story 2): the career's seed or starting state, the year and the team.
- **FR-009**: The fix MUST ship with a test that reproduces the failure from the fixed starting point of FR-002: a team that carries a veteran-minimum overage into the next draft. The test MUST fail with the original symptom (`... is over the cap beyond its veteran-minimum newcomers`) when the fix is reverted, and pass with it (constitution II). The same rule MUST still flag an overage that is not made of veteran-minimum signings. The multi-career test keeps its other checks.

### Key Entities

- **AI team**: any of the 31 teams of the career other than the coach's.
- **Payroll**: the sum of the salaries of every player under contract with the team: active, practice squad and injured reserve.
- **Veteran-minimum signing**: a player the team signed at exactly the veteran minimum salary, during this draft's completion or an earlier one, who still holds that contract with that team. RED-142 lets these take a team over the cap to reach 46 active players.
- **Salary cap**: the league rule `salaryCap` (301.1 million in the test database).

## Measurement _(mandatory)_

- **Events**: none new. The fix is a roster and cap rule inside the draft's completion, with nothing a player does to trigger it.
- **Features**: none.
- **Dashboards**: none.
- **Reading the effect**: the bug-fix test and the multi-career test of FR-009 are the check.
- **After the merge**: `/finish-issue` does not need `/sync-dashboards`, because the merge changes no analytics.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: The test of the carried overage fails without the fix and passes with it, every time it runs.
- **SC-002**: The cap-tight replay (every AI payroll set to the cap before each draft, at least 8 careers × 5 drafts) has 0 AI teams over the cap beyond their veteran-minimum signings.
- **SC-003**: Over the same replay, RED-119 and RED-142 still hold for every AI team after every draft completion (FR-004).
- **SC-004**: The multi-career test's run time grows by no more than about 10%, so the pre-push suite stays usable.

## Assumptions

- **Player notes**: none. The cause is in the test's rule, and the game does not change (Clarifications), so players see nothing.
- **Home highlight**: none.
- **Design source**: none. Logic-only fix.
- **Root cause found in the plan's research.** The probes that ran before the spec did not reproduce the failure. A seeded replay with every AI payroll set to the cap did (Findings). It is a throwaway probe, not part of the merge.
- **A rule gap was decided unattended.** The cause is a RED-142 veteran-minimum overage carried into a later draft. The recommended option was taken (Clarifications): keep RED-142's no-release rule and apply its exception across seasons in the test. The owner can still choose a cap cut or one-year contracts for these signings as a separate issue.
- **The coach's team is out of scope.** The issue is about the AI teams.
- **Trades are out of scope.** The cap rule here is checked after an offseason and a draft, as the multi-career test plays them. During a season, the trade rule (`validateTrade`) lets a team over the cap make a trade that does not raise its payroll, and this check does not model that (research R1).
- **The multi-career test stays unseeded.** Running new careers on every push is what found this bug. The change is that a failure can be replayed (FR-008), not that every run plays the same careers.
