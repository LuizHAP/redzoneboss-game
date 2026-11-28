# Feature Specification: AI Teams Start the Season with a Full Active Roster

**Linear**: RED-142 (https://linear.app/redzonegame/issue/RED-142/mercado-time-da-ia-comeca-a-temporada-com-elenco-ativo-pequeno)

**Feature Branch**: `lpansarini/red-142-mercado-time-da-ia-comeca-a-temporada-com`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "RED-142: Mercado: time da IA começa a temporada com elenco ativo pequeno. After several offseasons, AI teams reach week 1 with only 36 to 45 active players. The coach's team needs 46 to play week 1, but the AI has no minimum. Every AI team must reach a minimum of active players before week 1, within its salary cap."

## Original Issue

**RED-142: Mercado: time da IA começa a temporada com elenco ativo pequeno**

Project: Modo Carreira · Labels: Bug · Milestone: none · no comments.

> ## Contexto
>
> Ao investigar a RED-119, uma simulação de várias offseasons seguidas mostrou times da IA chegando à semana 1 com só 36 a 45 jogadores ativos. O limite é 53, e o time do técnico precisa de 46 para jogar a semana 1 (`weekOneShortfall`), mas a IA não tem mínimo nenhum.
>
> A cada offseason, aposentadorias e contratos que acabam tiram jogadores. A free agency da IA (`planAiSignings`) age em só metade dos times e contrata no máximo 2, e o draft não repõe o resto.
>
> ## Escopo
>
> - A montagem de elenco da IA (draft automático e/ou free agency) leva cada time a um mínimo de jogadores ativos antes da semana 1, respeitando o teto salarial.
> - Definir o mínimo (46 como o do técnico, ou outro valor).
>
> ## Pronto quando
>
> - Depois da offseason e do draft, todo time da IA tem pelo menos o mínimo de ativos, em várias offseasons seguidas.
> - Há teste cobrindo a regra.
>
> Agent notes: Achado na sonda da spec `specs/119-ai-kicker-after-offseason` (Findings): 10 carreiras x 6 offseasons com `runOffseason` + `autoCompleteDraft` e dados reais. Código relevante em `packages/league/src/`: `services/draft/completeDraft.ts` (roda `runAiMarket` e `trimTeams`), `domains/market/planAiSignings/planAiSignings.ts`, `domains/market/weekOneShortfall`.

## Clarifications

### Session 2026-11-27

- Q: What is the minimum? → A: 46 active players, the same `MINIMUM_ACTIVE` the coach's week 1 check uses (`packages/league/src/domains/market/marketThresholds/marketThresholds.ts`). One constant for both (FR-001).
- Q: Where do the missing players come from? → A: First the team's own practice squad moves up, then free agents are signed at the team's weakest positions. The same order RED-119 uses for K and P (`planRequiredPositions`) (FR-003, FR-004).
- Q: What if the cap runs out before the minimum? → A: Respect the cap. The team stays below the minimum. No player is released to make room (FR-006, FR-007). This was expected to be rare because undrafted rookies enter the pool at the veteran minimum salary; the plan's probe (research R0) showed it is not, and the owner's answer below replaces this one for a team the cap stops.
- Q: Are careers already past the draft repaired, and is the coach's team included? → A: No and no, as decided in RED-119. The rule acts from each career's next draft completion, and only on AI teams (FR-010, FR-011).
- Q: The plan's probe found the cap stops about one AI team per offseason from reaching 46 even at the veteran minimum, and in real-roster careers many AI teams start over the cap. Do they stay short? → A (owner, 2026-11-27, after the plan): No. To reach 46, an AI team may go over the cap, but only by signing free agents whose asking salary is the veteran minimum (`rules.veteranMinimumSalary`), on that ask. Any signing above the minimum must still fit the cap with the reserve of FR-006. Still no releases. A team stays short only when no free agent asking the veteran minimum is left in the pool (FR-006, FR-007, SC-001, SC-002).

### Session 2026-11-28 (follow-up after release)

- Q: `requiredPositionsAfterDraft.test.ts` failed in `yarn ci:local` with an AI team missing its punter in year 5. Why? → A: The minimum fill counted a missing backup K or P as a need, so short teams signed the league's few free-agent specialists as backups. A later offseason then lost more punters than the draft brought in, and a team with none had nobody to sign (RED-119's "nobody available" case). A deterministic replay of 200 careers × 5 offseasons showed 2 such drafts. Decision, decided unattended (owner to confirm): **the minimum fill never signs a second K or P**. A team that already holds one skips those positions and moves to the next in the needs order (FR-004). The same replay with this rule had 0 teams without K or P and 0 AI teams below 46.

## Design source

None. This is a logic-only bug fix: no screen is added or changed. The roster screens, the Market and the draft read the same rosters, so the larger AI rosters show up there with no screen change.

## Findings in the code

What the spec builds on, read on 2026-11-27 (the behaviour below is what exists today). Paths are under `packages/league/src/`.

- **Where AI rosters are built after the offseason.** `completeDraft` (`services/draft/completeDraft.ts`) is the single exit of the coach's draft and of the fast forward's `autoCompleteDraft`. In order it: puts the undrafted prospects in the free agent pool at `veteranMinimumSalary`; runs `runAiMarket`; runs `trimTeams` for every team but the coach's; runs `fillRequiredPositions` (RED-119's K and P guarantee); marks the draft complete. Drafted rookies join the active roster (`services/draft/writeDraftPicks.ts`).
- **Why AI rosters shrink.** In the offseason, `planExpiringReleases` frees the AI teams' non-starters whose contracts end, and retirement removes others. The AI market (`domains/market/planAiSignings/planAiSignings.ts`) lets each team act with a 50% chance (`AI_ACTS_CHANCE`) and sign at most 2 players per run (`AI_MAX_SIGNINGS_PER_RUN`). It only signs a player better than the team's weakest starter at that position. The draft adds a fixed number of rookies. Nothing refills a team to a minimum.
- **The minimum exists for the coach only.** `weekOneShortfall` (`domains/market/weekOneShortfall/weekOneShortfall.ts`) asks for a QB, a K, a P and `MINIMUM_ACTIVE` (46) active players. `readyForWeekOne` (`services/draft/readyForWeekOne.ts`) applies it to the coach's team only.
- **RED-119's guarantee.** `fillRequiredPositions` (`services/draft/fillRequiredPositions.ts`) with the pure planner `planRequiredPositions` (`domains/market/planRequiredPositions/planRequiredPositions.ts`) gives every AI team an active K and P: practice squad first, then the best affordable free agent. It may release a non-starter to make room when the active roster is full or the cap is short. It runs after `trimTeams`, so nothing undoes it.
- **How the team's needs are measured.** `teamNeedDetails` (`domains/draft/teamNeeds/teamNeeds.ts`) counts, per position, the missing starters and the missing backups (one backup per position). The draft's AI picks and the Market's needs box (`domains/market/rosterNeeds/rosterNeeds.ts`) use it. Starters plus one backup at every position add up to 49 players, so a team below 46 always misses at least one starter or backup.
- **Prices.** `askingContract` (`domains/market/askingContract/askingContract.ts`) asks `veteranMinimumSalary` plus a premium for overall above 55. So the cheapest possible free agent costs exactly the veteran minimum. A practice squad player's salary already counts in the team's payroll, so moving him up costs no cap space.
- **Reproduction.** The RED-119 probe (10 careers x 6 offseasons, real data, `runOffseason` + `autoCompleteDraft`) found AI teams with 36 to 45 active players after the draft. This spec did not run a new probe; the plan did (research R0), and its result led to the owner's veteran-minimum answer in Clarifications.
- **The multi-offseason test.** `services/draft/requiredPositionsAfterDraft.test.ts` already runs 12 careers x 5 consecutive offseasons and checks every AI team's K, P and roster limits after each draft. It does not check the active count or the payroll.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Every AI team starts the season with at least 46 active players (Priority: P1)

A player runs several seasons of the career. After each offseason and draft, every other team has at least 46 active players, like the coach's team must. Opponents play with real depth, not with a thin roster that wears out or fields players out of position.

**Why this priority**: it is the bug. A thin AI team is weaker than it should be, which skews its results, the standings and the league's stats.

**Independent Test**: run the offseason and the draft for many careers and years. After each one, count the active players of every AI team and check each has at least 46, or report the teams left short because no free agent asking the veteran minimum remained.

**Acceptance Scenarios**:

1. **Given** an AI team with 40 active players after the draft's market and trim, **When** the draft completes, **Then** the team has at least 46 active players.
2. **Given** an AI team with 46 or more active players, **When** the draft completes, **Then** this rule changes nothing on that team.
3. **Given** many careers and many consecutive offseasons, **When** each draft completes, **Then** every AI team has at least 46 active players, except a team for which no free agent asking the veteran minimum remained, which the test reports.

---

### User Story 2 - The team's own practice squad moves up first (Priority: P2)

When an AI team is short, its own practice squad players move up to the active roster before any free agent is signed. This costs no new contract and no cap space, and it keeps the team's own players.

**Why this priority**: it is the cheapest source and the owner's chosen order. Without it, P1 could still be met with free agents.

**Independent Test**: build an AI team with 42 active players and 6 on its practice squad, with free agents available. Complete the draft. The 4 best practice squad players are active, no free agent was signed for that team, and 2 remain on the practice squad.

**Acceptance Scenarios**:

1. **Given** an AI team with 42 active players and 6 practice squad players, **When** the draft completes, **Then** 4 practice squad players move up and no free agent is signed for it.
2. **Given** an AI team with 40 active players and 2 practice squad players, **When** the draft completes, **Then** both move up and 4 free agents are signed.
3. **Given** several practice squad players and fewer places to fill, **When** the draft completes, **Then** the ones with the highest overall move up, ties broken by player id.

---

### User Story 3 - Free agents fill the weakest positions within the cap (Priority: P2)

When the practice squad is not enough, the team signs free agents where it is weakest: positions with a missing starter first, then positions with a missing backup. A signing above the veteran minimum never takes it over the cap; only signings at the veteran minimum may, and only to reach 46. It never releases anyone to make room.

**Why this priority**: signing bodies at random positions would meet the count but leave real holes. The cap is a league rule the tests already hold; the owner allows the veteran-minimum exception so a team the cap stops still fields 46 (Clarifications).

**Independent Test**: build an AI team with no practice squad, 43 active players and no backup at two positions, with free agents available at every position. Complete the draft. The team signs 3 players, the first ones at the positions that lacked a starter or backup, and its payroll stays at or under the cap.

**Acceptance Scenarios**:

1. **Given** an AI team short of the minimum that misses a starter at one position, **When** the draft completes, **Then** its first signing is at that position.
2. **Given** an AI team short by 3 with cap space for exactly 3 players at the veteran minimum, **When** the draft completes, **Then** it signs 3 players at the veteran minimum, not 1 expensive player.
3. **Given** an AI team short by 4 with cap space for only 2 players at the veteran minimum, **When** the draft completes, **Then** it signs 4 players, every one asking the veteran minimum, the last 2 over the cap, and no player is released.
4. **Given** an AI team already over the cap and short of 46, **When** the draft completes, **Then** it signs only free agents asking the veteran minimum, never one asking more.
5. **Given** the same career, the same year and the same starting rosters, **When** the draft completes twice, **Then** the two results are identical.

---

### Edge Cases

- **Cap too tight**: the team signs what fits the cap, then free agents asking the veteran minimum, even over the cap, until it reaches 46. Nobody is released. It stays below 46 only when no free agent asking the veteran minimum is left; the game then picks its lineup from whoever is active, and the multi-offseason test reports the team instead of failing on it (SC-001).
- **Already over the cap**: a team over the cap before this rule signs only free agents asking the veteran minimum.
- **Pool runs dry**: there are not enough free agents for every short team. Teams fill in rounds (FR-005), so the shortage is spread across teams, and the teams left short are reported like the cap case.
- **Practice squad only**: a team short by 2 with 10 practice squad players moves up 2 and signs nobody.
- **RED-119 first**: the K and P guarantee may release one non-starter to make room for a K or P. The minimum fill runs after it, so that release is counted and refilled. The minimum fill never releases anyone, so it cannot remove the K or P the guarantee placed.
- **Injured reserve**: a player on injured reserve is not active and does not count toward the 46. His salary still counts in the payroll.
- **Limits**: the fill stops at 46 active players, well under the limit of 53. Moving practice squad players up only lowers the practice squad, so its limit of 16 holds.
- **No QB**: a team with no active QB has a missing starter there, so the needs order (FR-004) signs a QB first when one is affordable. A QB guarantee is not part of this rule (Assumptions).
- **First season**: a new career has no offseason before its first season. Seed rosters are not touched by this rule.
- **The coach's team** is never touched, even when it is below 46 (FR-010).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: After the offseason's draft completes, every team other than the coach's MUST have at least `MINIMUM_ACTIVE` (46) active players, unless no free agent it may still sign under FR-006 is left in the pool. The minimum MUST be the same constant the coach's week 1 check uses, so the two can never differ. This holds whether the coach picked in the draft or the draft was completed automatically, since both end in `completeDraft`.
- **FR-002**: The rule MUST run after the AI market, the roster trim and RED-119's K and P guarantee, as the last roster step of the draft's completion. It MUST NOT undo the K and P guarantee: it never releases a player and never changes who is active except by adding players.
- **FR-003**: A short team MUST first move up players from its own practice squad, the highest overall first, ties by player id, until it reaches 46 or its practice squad is empty. A promoted player keeps his contract.
- **FR-004**: If still short, the team MUST sign free agents, one at a time, at its weakest position. Weakest means: a position with a missing starter first, then a position with a missing backup, as measured by the draft's existing team needs (`teamNeedDetails`); when no position misses either, the position whose starters are weakest, as the AI market already ranks them. The needs MUST be measured again after each signing. At the chosen position the team signs the best free agent by overall (ties by player id) that it can afford under FR-006. If nobody at that position is affordable, it tries the next weakest position. A team that already holds an active K or P never signs another one here (Clarifications, 2026-11-28). When nobody at any position fits the cap, the same order picks among the free agents asking the veteran minimum (FR-006).
- **FR-005**: Free agents MUST be shared across short teams in rounds: in each round every team still below 46 signs at most one player, teams in team id order, until every team reaches 46 or no team can sign anyone. A free agent goes to one team only.
- **FR-006**: Every signing MUST be on the asking contract the market already gives the player (`askingContract`), never below or above it. A signing above the veteran minimum salary MUST keep the team's payroll at or under the salary cap and MUST also leave enough cap space to sign the rest of the players the team still needs at the veteran minimum salary, so that one expensive player never costs the team two or three cheap ones. When no free agent fits the cap, the team MAY go over the cap to reach 46, but only by signing free agents whose asking salary is the veteran minimum (`rules.veteranMinimumSalary`); it picks them in the needs order of FR-004. When no such free agent is left, the team stops below 46.
- **FR-007**: The rule MUST NOT release any player, to make room or for any other reason, even when the team is over the cap.
- **FR-008**: Every team MUST stay at or under the active roster limit (53) and the practice squad limit (16).
- **FR-009**: The same career, the same year and the same starting rosters MUST give the same result. The rule uses no random draw; no choice may depend on the clock or on the order of the database's rows.
- **FR-010**: The coach's team MUST NOT be changed by this rule. Its week 1 check (`readyForWeekOne`, which refuses week 1 below 46 active players and tells the coach to sign free agents in the Market) stays as it is.
- **FR-011**: Careers already past the draft are not repaired when this ships. An AI team already below 46 in a season in progress keeps its roster until its next draft completion. No data fix, no migration.
- **FR-012**: A team already at 46 or more active players MUST NOT change because of this rule: no promotion, no signing.
- **FR-013**: The result MUST show up through the existing screens with no screen change: the team rosters, the Market's free agent list and the draft read the same data.
- **FR-014**: The rule MUST ship with tests that fail without the fix (constitution II): a rules test for single teams with no database (already full, practice squad only, practice squad then free agents, needs order, cap reserve, cap too tight, over the cap only at the veteran minimum, pool shared in rounds, same input in another order gives the same result), and the multi-offseason league test, which MUST also check that every AI team has at least 46 active players after each draft and that a team over the cap got there only through players who joined it at the veteran minimum. The league test MUST list each team left below 46 with its cap space and the cheapest free agent's ask, and fail when that ask is the veteran minimum or fits the team's cap space. It MUST be shown to fail with the fix reverted.

### Key Entities

- **AI team**: any of the 31 teams of the career other than the coach's.
- **Active roster**: the players with status `active`. Only they play. At most 53; at least 46 after this rule, while free agents asking the veteran minimum remain.
- **Practice squad**: the players with status `practice_squad`. At most 16. They do not play but can move up.
- **Free agent pool**: the players with no team in the career, each with the asking contract the market computes. The cheapest ask is the veteran minimum salary.
- **Team needs**: per position, the missing starters and missing backups, as the draft already measures them.
- **Cap space**: the salary cap minus the team's payroll, which counts every player under contract (active, practice squad and injured reserve).

## Measurement _(mandatory)_

- **Events**: none new. The rule is a roster fix inside the draft's completion. A player does nothing to trigger it, and nothing about it is a choice to count.
- **Features**: none. No part of the game is added.
- **Dashboards**: none. No chart changes.
- **Reading the effect**: the league test of FR-014 is the check. In production, the effect shows as AI rosters of 46 or more in the roster screens and as fewer lopsided results; no event reports AI roster sizes today, and adding one would measure the simulation, not the player.
- **After the merge**: `/finish-issue` does not need `/sync-dashboards`: the merge changes no analytics.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Over at least 12 careers and 5 consecutive offseasons each, after every draft completion, 0 AI teams have fewer than 46 active players unless no free agent asking the veteran minimum remains in the pool. Each such case is listed by the test with the team's cap space and the cheapest remaining ask.
- **SC-002**: After every one of those completions, every AI team has an active K and an active P (RED-119 still holds), at most 53 active players, at most 16 on the practice squad, and either a payroll at or under the cap or, when over it, every player this rule signed while the team was over the cap signed at the veteran minimum.
- **SC-003**: Teams that already had 46 or more active players before this rule keep an identical roster: 0 changes made by this rule to them.
- **SC-004**: Running the same draft completion twice from the same start gives the same result for all 31 AI teams.
- **SC-005**: The multi-offseason test adds no more than about 10% to its current run time, so the pre-push suite stays usable.

## Assumptions

- **Player notes**: no `**Player notes**: none` line, on purpose. Players see the effect (fuller, stronger AI rosters), so the title of this spec is the item shown in the game's "What's new". The title is written for a player.
- **Home highlight**: none. This fix is not worth a headline on the site's home.
- **Design source**: none. Logic-only fix, no screen change.
- **The coach's team is out of scope.** The issue says "time da IA". The coach already has `readyForWeekOne`, and the coach decides who is on the team.
- **The place of the fix is the end of the draft.** `completeDraft` is the one step both drafts pass through, and it runs before week 1. Whether the rule is a new step or widens `fillRequiredPositions` is a choice for the plan, as long as FR-002 holds.
- **The AI market stays as it is.** Its 50% chance and 2-signing cap shape the weekly market during the season too (`runWeekMarket`). Changing it would change the season's market, which this issue does not ask for.
- **No QB guarantee.** `weekOneShortfall` also requires a QB. The needs order fills a missing QB first when one is affordable, but the rule only guarantees the count. A QB guarantee would widen RED-119's required positions and is a separate decision.
- **Mid-season drops** (injuries moving players to injured reserve during the season) are not covered. The issue is about the start of the season.
- **The test reuses RED-119's loop.** `requiredPositionsAfterDraft.test.ts` already runs 12 careers x 5 offseasons (about 30 s). Adding the count and cap checks there, instead of a second loop, keeps the pre-push suite's time (SC-005).
- **Signed players are not starters.** Like every AI signing, players placed by this rule carry `is_starter = false`. A one-year contract can leave again at the next offseason; the rule runs again at that draft.
