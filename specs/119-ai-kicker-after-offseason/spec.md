# Feature Specification: AI Teams Always Have a Kicker and a Punter After the Offseason

**Linear**: RED-119 (https://linear.app/redzonegame/issue/RED-119/mercado-time-da-ia-fica-sem-kicker-depois-da-offseason)

**Feature Branch**: `lpansarini/red-119-mercado-time-da-ia-fica-sem-kicker-depois`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "RED-119: Mercado: time da IA fica sem kicker depois da offseason. After the offseason and the draft, an AI team can have no active kicker (K) or punter (P). The game no longer crashes (an emergency kicker takes the kick), but the team has no real specialist. Every AI team must start week 1 with an active K and an active P."

## Original Issue

**RED-119: Mercado: time da IA fica sem kicker depois da offseason**

Project: Modo Carreira · Labels: Bug · Milestone: none · no comments.

> ## Contexto
>
> Na offseason, quando o contrato do único K ativo de um time da IA acaba, a free agency da IA não contrata outro kicker.
>
> No teste `fastForwardAfterStart.test.ts`, o Atlanta (team-atl) termina a offseason sem K ativo. Os outros kickers do elenco estão no practice squad. O draft às vezes cobre o buraco, às vezes não.
>
> Sem K, o jogo quebrava no primeiro field goal (`Player not found`). O PR #111 ([https://github.com/endzone-manager/endzone-simulator/pull/111](https://github.com/endzone-manager/endzone-simulator/pull/111)) evita a quebra com um kicker de emergência, em que o punter chuta. O time continua sem kicker de verdade.
>
> ## Escopo
>
> - A montagem de elenco da IA (free agency e/ou draft automático) garante pelo menos um K e um P ativos em cada time antes da semana 1.
> - Se o único K estiver no practice squad, ele pode subir para o elenco ativo.
> - Vale também para o long snapper, se o motor passar a usar.
>
> ## Pronto quando
>
> - Depois da offseason e do draft automático, todo time da IA tem K e P ativos.
> - Isso vale em todas as seeds testadas.
> - Há teste cobrindo a regra.

## Clarifications

### Session 2026-11-27

- Q: Should careers already past the draft, with an AI team already missing K or P, get a one-time repair when this ships? → A: No. The fix applies from the next offseason; the emergency kicker covers the games until then (FR-013).
- Q: The probe found AI teams with 36 to 45 active players after the offseason. Part of this issue? → A: No. It becomes a separate Linear issue.
- Q: Should the coach's own team also get K and P filled automatically? → A: No. AI teams only; the coach keeps the week 1 gate (Assumptions).

## Design source

None. This is a logic-only bug fix: no screen is added or changed. The Market and the roster screens already show whatever the active roster holds, so a real kicker shows up there with no change.

## Findings in the code

What the spec builds on, read on 2026-11-27 (the behaviour below is what exists today):

- **Where AI rosters change in the offseason.** `runOffseason` (`packages/league/src/services/offseason/runOffseason.ts`) ages and renews players. For the teams other than the coach's, `planExpiringReleases` (`packages/league/src/domains/market/planExpiringReleases/planExpiringReleases.ts`) frees every non-starter whose contract ends, and retirement removes others (`retirementChance`). Then the draft runs. When it completes, `completeDraft` (`packages/league/src/services/draft/completeDraft.ts`) runs `runAiMarket` and then `trimTeams` for every team but the coach's. The fast forward's `autoCompleteDraft` and the coach's own draft both end in `completeDraft`.
- **Why the hole stays.** `planAiSignings` (`packages/league/src/domains/market/planAiSignings/planAiSignings.ts`) lets each team act with a 50% chance, at most 2 signings per run, and only when the team is not full. Nothing requires a K or P: they are two of the 18 position groups the market weighs. The draft (`teamNeeds`, `chooseProspect`) only adds a bonus to a missing K or P.
- **The week 1 gate covers only the coach's team.** `readyForWeekOne` (`packages/league/src/services/draft/readyForWeekOne.ts`) uses `weekOneShortfall` (QB, K, P and 46 active players) and answers 409 for the coach's team only. No AI team is checked.
- **The emergency kicker.** `determineStarters` (`packages/league/src/services/instantGame/determineStarters.ts`, with the test `emergencyKicker.test.ts`, from PR #111) lets the punter kick when there is no kicker, and the reverse, and the best player kick when there is neither. It stays as the last line of defence.
- **Reproduction.** A probe run on 2026-11-27 (a throwaway test, not kept) ran `runOffseason` and `autoCompleteDraft` for 10 careers over 6 consecutive offseasons each (60 offseasons). Roughly one in ten to one in five of them ended with at least one AI team without an active K or without an active P (for example team-atl, team-hou, team-tb, team-lv). Free agents of that position existed every time (1 to 11), so the market could have filled the hole. The first offseason alone, on 44 careers, never failed: the hole shows up as ages and retirements accumulate, which is why the issue saw it "sometimes". The probe also found AI teams with fewer than 46 active players (36 to 45); that is a separate matter (see Assumptions).
- **Practice squad.** A player's squad is the `status` on `career_players` (`active`, `practice_squad`, `injured_reserve`, `free_agent`). Only `active` players enter a game: the live and instant simulation build their lineup from the active roster.
- **Long snapper.** `LS` exists as a position (seed data, retirement, the market's price table) and the starters selectors fill `specialTeams.ls`, but nothing in the engine reads it: no play uses a long snapper today.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Every AI team starts the season with a real kicker and punter (Priority: P1)

A player runs a season of the career. After the offseason and the draft, every other team has a real K and a real P on its active roster, so the opponents kick field goals, extra points and punts with specialists, not with an emergency stand-in.

**Why this priority**: it is the bug. A team with no K plays the whole season with the punter or an outfield player kicking, which skews the team's results and the league's standings.

**Independent Test**: run the offseason and the draft for many careers and years; after each one, list the active roster of every AI team and check that each has a K and a P.

**Acceptance Scenarios**:

1. **Given** an AI team whose only active K retired or left in the offseason and the draft did not give the team a K, **When** the draft completes, **Then** the team has an active K.
2. **Given** an AI team whose only active P left, **When** the draft completes, **Then** the team has an active P.
3. **Given** an AI team that lost both its K and its P, **When** the draft completes, **Then** the team has both.
4. **Given** a team that already has an active K and an active P, **When** the draft completes, **Then** its K and P and the rest of its roster are untouched by this rule.
5. **Given** many careers and many consecutive offseasons, **When** each draft completes, **Then** no AI team in any of them lacks an active K or P.

---

### User Story 2 - A kicker on the practice squad moves up first (Priority: P2)

When the team has a K or P on its practice squad, that player is moved to the active roster before any free agent is signed. This costs the team no new contract and matches what the issue asked ("se o único K estiver no practice squad, ele pode subir").

**Why this priority**: it is the cheapest fix and keeps the team's own player. It is a refinement of P1: without it, P1 would still be met by signing a free agent.

**Independent Test**: build an AI team with no active K, one K on the practice squad and free agents available; complete the draft; the practice squad K is active, no free agent K was signed for that team, and the practice squad has one fewer player.

**Acceptance Scenarios**:

1. **Given** an AI team with no active K and a K on its practice squad, **When** the draft completes, **Then** that K is active and no outside K was signed for the team.
2. **Given** two Ks on the practice squad, **When** the draft completes, **Then** the one with the higher overall rating moves up.
3. **Given** no K on the practice squad, **When** the draft completes, **Then** the best free agent K that the team can afford is signed to the active roster (User Story 1).

---

### User Story 3 - The fix respects roster limits, the cap and the seed (Priority: P2)

Fixing a K or P hole never breaks the other rules of the league: the active roster stays at or under its limit, the salary cap is respected, and the same career and the same offseason give the same result every time.

**Why this priority**: the league's rules are tested and a fix that breaks them moves the bug elsewhere.

**Independent Test**: complete the draft for a team whose active roster is full and has no K; check the roster size, the payroll and a second run with the same seed.

**Acceptance Scenarios**:

1. **Given** an AI team at the active roster limit with no K, **When** the draft completes, **Then** the team has a K and is still at or under the limit, having let go of its least valuable player who is neither a starter nor needed to keep a K and a P.
2. **Given** an AI team whose payroll leaves no room for any K's asking price, **When** the draft completes, **Then** the rule falls back as described in the Edge Cases and the payroll never goes over the cap.
3. **Given** the same career, the same year and the same starting rosters, **When** the offseason is run twice, **Then** the two results are identical.

---

### Edge Cases

- No free agent K or P exists and none is on the practice squad: the team stays without one, the emergency kicker still covers the games, and nothing fails. This did not happen in the probe (free agent kickers and punters were always available).
- The team has no cap room for the cheapest available K or P: the team is not pushed over the cap. Making room by letting a player go with a higher salary is allowed only when it keeps the team under the cap and the limits; if no such move exists, the team stays without one as in the first edge case.
- The active roster is full and the practice squad K would move up: that would put the team one over the limit, so the team first lets go of its least valuable player who is not a starter and not its only K or P (User Story 3).
- A K or P who is hurt (injured reserve) is not active: it does not count as the team's K or P.
- The coach's team is never touched by this rule (see Assumptions).
- The first season of a career has no offseason: seed rosters already carry a K and a P for every team, so nothing runs.
- A career that is already past the draft when the fix ships is not repaired (see the open question in the Functional Requirements).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: After the offseason's draft completes, every team other than the coach's MUST have at least one active K and at least one active P. This holds whether the coach picked in the draft or the draft was completed automatically (the fast forward), since both end the same way.
- **FR-002**: The rule MUST hold for every seed. The seed is derived from the career and the year, so the tests MUST cover many careers and many consecutive offseasons, not one.
- **FR-003**: When a team lacks an active K (or P) and has one on its practice squad, that player MUST move to the active roster before any free agent is signed. If there is more than one, the one with the highest overall rating moves up.
- **FR-004**: When the team has none on the practice squad, the best free agent at that position that the team can afford MUST be signed to the active roster, on the asking contract the market already gives that player (`askingContract`), within the team's cap space.
- **FR-005**: The fix MUST keep each team's active roster at or under the active roster limit and its practice squad at or under the practice squad limit. When the active roster is full, the team MUST first let go of its least valuable player, chosen by the same value the draft's roster trim already uses, who is not a starter and is not the team's only K or only P.
- **FR-006**: The fix MUST NOT push any team over the salary cap.
- **FR-007**: The same career, the same year and the same starting rosters MUST give the same result. No random call may depend on the clock or on the order of the database's rows.
- **FR-008**: A team that already has an active K and an active P MUST NOT change because of this rule: no signing, no release, no promotion.
- **FR-009**: The coach's team MUST NOT be changed by this rule. Its existing week 1 check (`readyForWeekOne`, which refuses week 1 and tells the coach to sign a kicker or punter in the Market) stays as it is.
- **FR-010**: The emergency kicker in `determineStarters` MUST stay as it is. It remains the last resort when a team still has no K or P (for example when no player of that position can be found or afforded).
- **FR-011**: The long snapper is out of scope: the engine does not use it today (see Findings). The rule MUST be easy to widen to another position later without a new mechanism, but this spec does not add LS to it.
- **FR-012**: The result MUST show up through the existing screens with no screen change: the team's roster, the Market's lists of free agents and the offseason summary read the same data.
- **FR-013**: Careers already past the draft are not repaired when this ships. An AI team already without K or P in a season in progress keeps the emergency kicker until its next offseason, whose draft fills the hole. No data fix or migration.
- **FR-014**: The rule MUST ship with tests that fail without the fix (constitution II): a rules test for a single team (practice squad first, free agent second, full roster, no cap room, nobody available, already covered) and a league test that runs the offseason and the draft over many careers and years and checks every AI team. The league test MUST be shown to fail with the fix reverted. Where it fits, `fastForwardAfterStart.test.ts` MUST also check that no AI team lacks a K or P after the fast forward's offseason and draft.

### Key Entities

- **AI team**: any of the 31 teams of the career other than the coach's.
- **Active roster**: the players of a team with status `active`. Only they play. At most 53.
- **Practice squad**: the players with status `practice_squad`. At most 16. They do not play, but can be moved up.
- **Free agent pool**: the players with no team in the career, with the asking contract the market computes.
- **Required position**: K and P. (QB is also required by the coach's week 1 check; see Assumptions.)

## Measurement _(mandatory)_

- **Events**: none new. The rule is a roster fix inside the offseason and the draft. A player does nothing to trigger it and nothing about it is a choice to count.
- **Features**: none (no part of the game is added).
- **Dashboards**: none. No chart changes.
- **Reading the effect**: the test of FR-014 is the check. In production, a team playing with the emergency kicker does not show up in any event today; the owner reads the effect as the standings and the stats' leaders (field goals and punts) looking normal.
- **After the merge**: `/finish-issue` does not need `/sync-dashboards`: the merge changes no analytics.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Over at least 12 careers and 5 consecutive offseasons each, after every draft completion, 0 AI teams lack an active K and 0 lack an active P (the probe saw about a fifth of the offseasons fail before the fix).
- **SC-002**: After every one of those completions, every AI team has at most 53 active players, at most 16 on the practice squad and a payroll at or under the cap.
- **SC-003**: Teams that already had a K and a P before the fix keep an identical roster: 0 changes made by this rule to them.
- **SC-004**: Running the same offseason twice from the same start gives the same result for all 31 teams.
- **SC-005**: In the tests' games after those offseasons, no AI team uses the emergency kicker.

## Assumptions

- **Player notes**: the spec has no `**Player notes**: none` line on purpose. Players do see the effect (AI teams field real kickers and punters), so the title of this spec is the item shown in the game's "What's new". The title is written for a player.
- **Home highlight**: none. This fix is not worth a headline on the site's home.
- **Design source**: none. Logic-only fix, no screen changes.
- **The coach's team is out of scope.** The issue says "time da IA". The coach already has its own rule: `readyForWeekOne` refuses week 1 and says what to sign. The coach decides who is on the team, so the game does not sign players for the coach. If the owner wants the coach's team fixed automatically too, it is a new issue.
- **QB is out of scope.** `weekOneShortfall` also requires a QB, but the issue only asks for K and P, and the probe did not look at QB. The rule is written for K and P, and widening it (FR-011) is left for when it is needed.
- **The place of the fix is the end of the draft.** The draft's completion is the one step both the coach's draft and the fast forward's automatic draft pass through, and it runs before week 1 (`readyForWeekOne` refuses week 1 while the draft is open). Whether it lives in the AI market or as its own step after it is a choice for the plan.
- **Roster size below 46 is out of scope.** The probe found AI teams with fewer than 46 active players after the offseason. That is a different problem (no AI minimum) and not in this issue; the owner asked for a separate Linear issue.
- **Kickers and punters are cheap.** The market prices K and P at 0.3 of the base (`POSITION_PRICE`), so cap room is rarely the blocker. The cap edge case is a safety rule, not a common case.
- **Mid-season losses** (a K or P on injured reserve in the middle of the season) are not covered: the issue is about the offseason, and the weekly AI market and the emergency kicker already exist for the season.
- **Existing careers** are not repaired (FR-013, the owner's answer).
