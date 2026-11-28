# Feature Specification: Fast-Forward a Test Career to a Scenario

**Linear**: RED-116 (https://linear.app/redzonegame/issue/RED-116/admin-cenarios-no-avanco-rapido-da-carreira)

**Feature Branch**: `lpansarini/red-116-admin-cenarios-no-avanco-rapido-da`

**Created**: 2026-11-28

**Status**: Draft

**Player notes**: none

**Input**: User description: "RED-116: Admin: cenários no avanço rápido da carreira. The admin's fast forward (RED-96) takes a career to a point in its calendar, but the engine decides every game, so the team ends wherever it ends. The admin picks a scenario besides the calendar point: alive in or eliminated in a playoff round, fired, champion. The fast forward reaches the chosen scenario, to test the screens of each case. Done when the admin takes a career to each scenario on the list, with a test."

## Original Issue

**RED-116: Admin: cenários no avanço rápido da carreira**

Team RedzoneGame · project Fundação técnica · no milestone · label Improvement · no comments.

The description is copied below as it stands in Linear, including the drafted spec in its collapsible section. That draft is the basis of this spec; where the code read on 2026-11-28 says otherwise, the section "Findings in the code" corrects it.

> ## Contexto
>
> O avanço rápido do admin ([RED-96](https://linear.app/redzonegame/issue/RED-96/admin-avancar-uma-carreira-simulando-as-semanas-de-verdade)) leva uma carreira até um ponto do calendário, mas cada jogo é decidido pelo motor, então o time chega aonde chegar. A spec 096 deixou para depois os cenários, como "time eliminado no Wild Card".
>
> ## Escopo
>
> - O admin escolhe um cenário além do ponto do calendário: classificado ou eliminado nos playoffs, numa rodada; demitido; campeão.
> - O avanço rápido chega ao cenário escolhido, para testar as telas de cada caso.
>
> ## Pronto quando
>
> - O admin leva uma carreira a cada cenário da lista, com teste.
>
> ## Perguntas em aberto
>
> 1. Is "missed the playoffs" also a scenario, and is "fired" only the mid-season losing streak or also a Black Monday dismissal on its own? — proposed default: no "missed the playoffs" (not in the issue's list), and one "fired" that loses every game, so the losing streak dismisses the coach as soon as the grace weeks end
> 2. May a scenario run on a real player's career after the explicit confirmation of RED-96 FR-009? — proposed default: no, a steered season never reaches a real player's career
> 3. Steer by trying seed variations, or by another means (writing scores, weakening or boosting the roster for the run)? — proposed default: seed variations, since written scores break the stats and the play-by-play, and roster changes leak into the season's player data
>
> **Spec (Spec Kit, 116-fast-forward-scenarios)** _(a collapsible section in the issue)_
>
> ### Design source
>
> Artboard to draw on the first page of the Design canvas "Redzone Boss Admin" (the admin screens), shown to the owner before `/speckit-plan`: the career fast-forward screen with the new "Scenario" choice next to the calendar targets (the scenario list and its round), and the run's end message when a scenario is reached or turns out unreachable. The rest of the screen (career header, progress list, confirmation) stays as RED-96 built it.
>
> ### User Scenarios & Testing
>
> #### User Story 1 - Take a career to a playoff scenario (Priority: P1)
>
> An admin opens a test career in `/admin/careers/<id>` and, instead of a calendar target, picks a scenario: the team still alive in a playoff round, the team eliminated in a round, or the team champion. The run plays week by week as today. The team's own games are still played by the engine, with play-by-play and stats, but each one ends with the result the scenario needs. The run stops where the scenario's screens can be seen.
>
> **Why this priority**: the playoff screens (bracket, elimination, title) can only be checked today by fast-forwarding and hoping; this is most of the issue.
>
> **Independent Test**: on a test career at week 1, pick "eliminated in the Wild Card" and run; the career stops after the Wild Card round with the team seeded, its Wild Card game lost, and its season over.
>
> **Acceptance Scenarios**:
>
> 1. **Given** a test career in the regular season, **When** the admin runs "alive in round R" (Wild Card, Divisional, Conference or Super Bowl), **Then** the team is seeded, has won every playoff game before R (or had the bye), and the run stops before the team's game of round R.
> 2. **Given** a test career in the regular season, **When** the admin runs "eliminated in round R", **Then** the team is seeded, wins every playoff game before R, loses its game of R, and the run stops right after that round closes.
> 3. **Given** a test career in the regular season, **When** the admin runs "champion", **Then** the team wins every playoff game, the champion recorded is the team and the season is completed.
> 4. **Given** a Wild Card scenario, **When** the regular season closes, **Then** the team holds a seed that plays in the Wild Card round (not its conference's top seed, which has the bye).
> 5. **Given** any scenario run, **When** a steered game is opened afterwards from the career's schedule, **Then** it shows a full play-by-play, a box score and player stats whose score is the game's final score.
>
> ---
>
> #### User Story 2 - Take a career to a dismissal (Priority: P1)
>
> The admin picks "fired". The run plays the season with the team losing its games until the coach is dismissed, and stops at the week of the dismissal, so the owner sees the dismissal and the offers.
>
> **Why this priority**: the dismissal and offers screens (RED-14) are the hardest to reach by playing; a coach has to lose for weeks.
>
> **Independent Test**: on a test career at week 1, run "fired"; the run stops at the week the dismissal is written, and opening the game as the owner leads to the offers.
>
> **Acceptance Scenarios**:
>
> 1. **Given** a test career before week 7, **When** the admin runs "fired", **Then** the team loses its games, the coach is dismissed after the grace weeks for the losing streak, and the run stops at that week.
> 2. **Given** the career after that run, **When** its owner opens the game, **Then** the owner is taken to the offers, as after any dismissal.
>
> ---
>
> #### User Story 3 - A scenario that cannot be reached is said so (Priority: P2)
>
> A scenario may already be out of reach (the team was eliminated, the regular season is over for "fired") or may become so during the run (the team cannot win a game it must win). The page refuses the first case before the run starts, and stops the second with the reason, leaving the career at its last closed week as any failed run does.
>
> **Why this priority**: without it, a run could play to the end of the season and leave the admin guessing why the screen is not there.
>
> **Independent Test**: on a career whose team is already out of the playoffs, pick "champion": the page refuses it and says where the career stands.
>
> **Acceptance Scenarios**:
>
> 1. **Given** a career whose team is already eliminated, **When** the admin picks any playoff scenario, **Then** the page refuses it and says why.
> 2. **Given** a career past its regular season, **When** the admin picks "fired", **Then** the page refuses it.
> 3. **Given** a run whose steered game ends without the needed result after every allowed attempt, **When** that happens, **Then** the run stops, the career stays at the last closed week with no game in progress, the mark is lifted, and the page names the week and the reason.
> 4. **Given** a run that reached the end of the regular season with the team unseeded, **When** the playoffs start, **Then** the run stops and says the team did not qualify.
>
> #### Edge Cases
>
> - A dismissal on Black Monday or for a losing streak during a playoff scenario run: the run stops at that week and says the coach was dismissed.
> - The team has a bye week, or the top seed's Wild Card bye in a later-round scenario: the week closes and the run moves on.
> - A tie in a steered game does not count as the needed win or loss; it is another attempt.
> - The career's owner already has an open dismissal: no scenario is offered until an offer is accepted.
> - A scenario run on a career already in the playoffs, with the team still alive: it steers only the remaining games.
> - The admin cancels or abandons a scenario run: it ends like a calendar run (RED-96 FR-007); games already played keep their results.
>
> ### Requirements
>
> #### Functional Requirements
>
> - **FR-001**: Admins MUST be able to pick a scenario as the run's target, besides the calendar targets: alive in a playoff round (Wild Card, Divisional, Conference, Super Bowl), eliminated in a playoff round (the same four), champion, or fired. \[NEEDS CLARIFICATION: is "missed the playoffs" also a scenario, and is "fired" only the mid-season losing streak or also a Black Monday dismissal on its own? — proposed default: no "missed the playoffs" (not in the issue's list), and one "fired" that loses every game, so the losing streak dismisses the coach as soon as the grace weeks end\]
> - **FR-002**: Scenarios MUST be offered only on test careers (owned by an admin); a career of any other player keeps the calendar targets only. \[NEEDS CLARIFICATION: may a scenario run on a real player's career after the explicit confirmation of RED-96 FR-009? — proposed default: no, a steered season never reaches a real player's career\]
> - **FR-003**: Only the career team's own games MUST be steered. Every other game of the season MUST be played as in normal play, so standings and seeding follow from real results.
> - **FR-004**: A steered game MUST still be played by the engine, through the same path as the team's game in a calendar run, and MUST end with a full play-by-play, a box score and player stats that match its final score. No score is ever written by hand.
> - **FR-005**: The result MUST be steered by choosing which seed the team's game is played with: the run tries seed variations of that game until one ends as the scenario needs (win or loss), up to a fixed number of attempts, and the game keeps the variation it was played with so it still replays from its seed. \[NEEDS CLARIFICATION: steer by trying seed variations, or by another means (writing scores, weakening or boosting the roster for the run)? — proposed default: seed variations, since written scores break the stats and the play-by-play, and roster changes leak into the season's player data\]
> - **FR-006**: Normal play MUST keep today's seeds: every game not steered by an admin scenario run (the Central, live games, other careers, the week's other games) MUST be played exactly as before, so the seeded game suites do not change.
> - **FR-007**: For a Wild Card scenario the team MUST finish the regular season as a seed that plays in the Wild Card round; for later rounds any seed is fine.
> - **FR-008**: The run MUST stop where each scenario is seen: before the team's game of round R for "alive in R", right after round R closes for "eliminated in R", when the season is completed for "champion", and at the week the dismissal is written for "fired".
> - **FR-009**: A scenario that is already out of reach MUST be refused before the run starts, saying where the career stands. A scenario that becomes unreachable during the run (attempts exhausted, team unseeded, coach dismissed on the way) MUST stop the run as a failure, with the week and the reason, and leave the career usable at its last closed week (RED-96 FR-008).
> - **FR-010**: A scenario run MUST keep everything RED-96 guarantees: one week per server call well under the function time limit, the career marked while it runs, the owner locked out, the mark lifted when the run ends, fails, is cancelled or lapses.
> - **FR-011**: Each scenario MUST have an automated test that takes a career to it and checks what the scenario's screens read: the seed, the round results, the champion, or the dismissal and its offers.
>
> #### Key Entities
>
> - **Scenario**: a target of a fast-forward run given as a result instead of a calendar point: alive in round R, eliminated in round R, champion, fired. Stored with the run's mark like a calendar target.
> - **Steered game**: one of the career team's games played during a scenario run with a seed variation chosen for its result. It keeps that variation so it replays from its seed.
>
> ### Measurement
>
> - **Events**: no new event. `admin_career_fast_forwarded` (RED-96) gains `scenario` (the scenario and its round, null for a calendar target) and `steered_games` (how many of the team's games had their result steered), and its `outcome` keeps the same values; an unreachable scenario is `failed`.
> - **Features**: none (an admin tool, not part of the game).
> - **Dashboards**: none. The event stays `offDashboard` for the reason RED-96 gave: the dashboards filter admin accounts out, and the event is read in PostHog's event list when auditing.
>
> ### Success Criteria
>
> #### Measurable Outcomes
>
> - **SC-001**: Every scenario of the list (alive in each of the four rounds, eliminated in each of the four rounds, champion, fired) is reached from week 1 of a test career, each proved by an automated test.
> - **SC-002**: In every steered game, the box score's points and the play-by-play's scoring plays add up to the game's final score.
> - **SC-003**: The seeded game snapshots and the seeded realism suites do not change.
> - **SC-004**: No server call of a scenario run takes more than a third of the platform's function time limit, attempts included.
> - **SC-005**: A scenario already out of reach is refused before any week is played, in 100% of the refusal cases listed in User Story 3.
>
> ### Assumptions
>
> - Each career plays in its own league (its seasons belong to it), so steering a test career's games touches no other career's season.
> - A game's seed comes today from its id and the snap number; a variation adds to that and is stored with the game. A game with no variation is played exactly as now. The exact form is a plan decision.
> - Winning every regular-season game qualifies the team; a Wild Card scenario drops enough games to miss its conference's top seed. How many, and which, is a plan decision.
> - The dismissal rules of RED-14 do not change: "fired" reaches the dismissal by losing, not by writing trust values.
> - The fixed number of attempts per steered game is a plan decision, sized so a weak team can still win a game within the time limit of FR-010.
> - Messages on the admin page are in Portuguese, like the rest of the fast-forward screen.

## Clarifications

### Session 2026-11-28

The owner was away; the three open questions of the issue were decided unattended with the proposed default; owner to confirm.

- Q: Is "missed the playoffs" also a scenario, and is "fired" only the mid-season losing streak or also a Black Monday dismissal on its own? → A: No "missed the playoffs": it is not in the issue's list. There is one "fired" scenario. Its run loses every game of the team, so the losing-streak rule dismisses the coach once the grace weeks are over; the run stops at the first dismissal written, whatever its reason (FR-001, FR-008). Decided unattended with the proposed default; owner to confirm.
- Q: May a scenario run on a real player's career after the explicit confirmation of RED-96 FR-009? → A: No. Scenarios run only on test careers (owned by an admin). A steered season never reaches a real player's career (FR-002). Decided unattended with the proposed default; owner to confirm.
- Q: Steer by trying seed variations, or by another means (writing scores, weakening or boosting the roster for the run)? → A: Seed variations. Written scores break the stats and the play-by-play, and roster changes leak into the season's player data (FR-004, FR-005). Decided unattended with the proposed default; owner to confirm.
- Q: How many attempts may one steered game take before the run gives up? The boards drew 20. → A: 40 attempts per steered game (research D3), spread over calls of at most 10; the screen's failure message says "depois de 40 tentativas" (FR-005, FR-009, FR-010). Decided unattended; owner to confirm.
- Q: Does a week whose attempts are spread over several server calls show a row for each call in the progress list? → A: No. A pending call adds no row; the week's row appears once, when the week closes (FR-011). Decided unattended; owner to confirm.

## Design source

The admin sees new things on the fast-forward screen, so the build follows artboards on the Design canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), first page (the admin screens). They must be drawn and shown to the owner before `/speckit-plan`. No artboard was given with the issue, and spec 096 names no board for the fast-forward screen, so the first board also draws the screen as RED-96 built it (`packages/website/admin/screens/careerFastForwardScreen/careerFastForwardScreen.tsx`).

Boards to draw:

1. **"Carreira · avanço com cenário (RED-116)"**: desktop, `/admin/careers/<id>` on a test career. The "Parar em" choice (`targetPicker.tsx`) with a new "Cenário" choice next to the calendar targets: "Vivo em", "Eliminado em" (each with its round: Wild Card, Divisional, Conference, Super Bowl), "Campeão" and "Demitido". The career header, the "Avançar" and "Parar" buttons and the week list stay as they are.
2. **"Carreira · avanço com cenário, carreira de jogador (RED-116)"**: the same screen on a career whose owner is not an admin. It offers only the calendar targets, with one line saying scenarios run only on admin careers (FR-002).
3. **"Carreira · cenário alcançado (RED-116)"**: the end of a run that reached its scenario: the week list as today, then the end state naming the scenario (today the chip reads "Chegou ao alvo").
4. **"Carreira · cenário fora de alcance (RED-116)"**: the two refusals. Before the run: the message under the buttons saying where the career stands and why the scenario cannot be reached. During the run: the failure message with the week and the reason (FR-009).

The labels above are proposals in Portuguese, like the rest of the screen. The boards decide the wording. Until the boards exist, the layout in this spec is a proposal; the build follows the boards.

## Findings in the code

Read on 2026-11-28 on `origin/main` (`a3e76c27`). Paths are under `packages/`.

1. **The run plays one week per server call. Confirmed.** The browser loops on `fastForwardStep` (`website/admin/screens/careerFastForwardScreen/useFastForwardRun.ts`). Each call runs `fastForwardWeek` (`league/src/services/fastForward/fastForwardWeek/fastForwardWeek.ts`): the team's game is kicked off (`executeLiveOpeningKickoff(game.id, 'away')`) and played out (`finishLiveGame`), then the week is closed (`advanceSeasonWeek`). The week's other games are decided at the kickoff (`decideWeekGames` inside `runLiveChange`), or by `fastForwardWeek` itself on a bye.
2. **The target lives in the run's mark. Confirmed; no migration for it.** `FastForwardTarget` (`league/src/services/fastForward/types.ts`, checked by `website/admin/server/actions/careers/fastForwardTargetSchema.ts`) is kept in `FastForwardMark`, stored in the `careers.fast_forward` jsonb column (`database/src/schema/careers.ts`). `targetReached` and `targetRefusal` (`fastForward/targetReached/targetReached.ts`) decide when a run stops and what it refuses, from the calendar position alone.
3. **A game's seed comes from its id and the snap number. Confirmed, with two more uses.** `seedOf(gameId, snap)` hashes `` `${gameId}#${snap}` `` (`league/src/services/backgroundGameSimulation/snapSeed/snapSeed.ts`). `seedForChange` in `backgroundGameSimulationFacade.ts` reseeds every change. `finishInOneChange` gives each remaining play the seed of the snap it would have been. The week's other games use the same `seedOf` (`weekGamePlayer.playSnap`). Also: a new worker starts from `seedFromGameId(game.id)` (`workerUtils.ts`, `liveGameWorkerFactory.ts`), and the field's drawing salts `seedOf` (`liveSketch.ts`).
4. **There is no place to keep a seed variation today.** `games` (`database/src/schema/games.ts`) has no seed column. `live_games` (`database/src/schema/liveGames.ts`) keeps `snap`, `situation`, `answer` and `rosters`, and stays after the game (it is deleted only with the career, `careerDeletion/deleteLiveAndPlayRows.ts`). Keeping the variation means a new column, which is a migration, or a field in the saved situation. This is a plan decision.
5. **A wrong result can be undone without touching the rest of the week.** The kickoff is one transaction (`runLiveChange`), which also saves the week's other games (`saveDecidedPlays`). `finishInOneChange` plays the rest of the team's game in a second transaction, and that transaction also completes it: the sink's `complete` write runs `finalizeGame` (score, team records, player stats) and `revealWeekGames`. The other games are decided before the team's game, with their own seeds, so a different variation of the team's game does not change them (FR-003). How an attempt is undone is a plan decision.
6. **The dismissal rules (RED-14) work on trust, not on results.** `recordWeekJob` (`league/src/services/job/recordWeekJob.ts`) runs inside `advanceSeasonWeek` for each closed week. `dismissalReason` (`league/src/domains/job/dismissalRule/dismissalRule.ts`, thresholds in `jobThresholds/jobThresholds.ts`):
   - losing streak: the week is past `GRACE_WEEKS` (6) and the last 3 job scores are all under 20;
   - Black Monday: only on the week that closes the regular season, when the score is under 30, or the owner's trust is under 20 for a "contend" or "playoffs" goal.

   The job score is the coach's trust after each game, not the game's result. So losing every game does not guarantee a dismissal at week 7. It is the earliest possible week. The test helper `website/game/server/testing/dismissCareerForTest.ts` writes 10–30 losses and finds the dismissal "a few weeks in".

7. **No dismissal happens in the playoffs.** `recordWeekJob` returns nothing for a week past `totalWeeks`, and nothing while a dismissal is open. This corrects the draft's edge case "a dismissal ... during a playoff scenario run": a dismissal can only come in a regular-season week.
8. **A calendar run ignores dismissals today.** `advanceSeasonWeek` returns the week's `dismissal`, but `fastForwardWeek` does not read it, so a run goes on past it. A dismissed owner is sent to the fired screen (`gamePaths.fired`, `website/game/server/session/requirePlayer.ts`), and their game actions are refused (`playerAction.ts`). The draft's "opening the game leads to the offers" holds.
9. **Playoffs.** `startPlayoffs.ts` seeds the teams when the regular season's last week closes (`advanceSeasonStage.ts`). There are seeds 1 to 7 per conference, and 1 to 4 are division winners (`season/playoffService.ts`). The 1 seed skips the Wild Card round (`byeTeams` in `season/stages/roundResults.ts`). `closePlayoffRound.ts` sets each loser's `playoffFinish` to the round, sets `champion` on the Super Bowl winner and completes the season. A playoff week is `totalWeeks + 1 + round index` (`shared/src/utils/playoffWeeks.ts`). A playoff game cannot end tied (`roundResults` throws).
10. **Test careers.** "Test career" means a career whose owner is an admin (`ownerIsAdmin`, `fastForward/listCareers/listCareers.ts`). An account has one active career (`careers_one_active_per_user`). Since RED-134 (`specs/134-admin-career-restart`), an admin can delete their own career from the Central's admin panel, on the live site too, and start again at week 1. That is how a fresh test career is made between two scenarios.
11. **Time per call.** RED-96 measured a kickoff at about 0.9 s and a Sim to End at about 4.0 s in production, against a 300 s function limit (`specs/096-admin-career-fast-forward/research.md`, D5). Each extra attempt costs about one more Sim to End. So about twenty attempts fit in a third of the limit. The draft's "one week per server call" (FR-010) cannot always hold for a weak team that must win (FR-010 below).
12. **The event.** `admin_career_fast_forwarded` (`website/lib/analytics/eventProperties.ts`, `eventCatalog.ts`, sent by `website/admin/server/actions/careers/sendRunEnded.ts`) has `target` as one of the four calendar values. A scenario run needs a value of its own (Measurement).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Take a test career to a playoff scenario (Priority: P1)

An admin opens a test career in `/admin/careers/<id>` and, instead of a calendar target, picks a scenario: the team alive in a playoff round, the team eliminated in a round, or the team champion. The run plays week by week, as today. The engine still plays the team's games, with play-by-play and stats, but each one ends with the result the scenario needs. The run stops where the scenario's screens can be seen.

**Why this priority**: the playoff screens (bracket, elimination, title) can only be checked today by fast-forwarding and hoping. This is most of the issue.

**Independent Test**: on a test career at week 1, pick "eliminated in the Wild Card" and run. The career stops after the Wild Card round, with the team seeded, its Wild Card game lost and its season over.

**Acceptance Scenarios**:

1. **Given** a test career in the regular season, **When** the admin runs "alive in round R" (Wild Card, Divisional, Conference or Super Bowl), **Then** the team is seeded, has won every playoff game before R (or had the bye), and the run stops before the team's game of round R.
2. **Given** a test career in the regular season, **When** the admin runs "eliminated in round R", **Then** the team is seeded, wins every playoff game before R, loses its game of R, and the run stops right after round R closes.
3. **Given** a test career in the regular season, **When** the admin runs "champion", **Then** the team wins every playoff game, the champion recorded is the team, and the season is completed.
4. **Given** a Wild Card scenario, **When** the regular season closes, **Then** the team holds a seed from 2 to 7, which plays in the Wild Card round.
5. **Given** any scenario run, **When** a steered game is opened afterwards from the career's schedule, **Then** it shows a full play-by-play, a box score and player stats, and they add up to the game's final score.

---

### User Story 2 - Take a test career to a dismissal (Priority: P1)

The admin picks "fired". The run plays the season with the team losing its games until the coach is dismissed. It stops at the week of the dismissal, so the owner sees the dismissal and the offers.

**Why this priority**: the dismissal and offers screens (RED-14) are the hardest to reach by playing, because a coach has to lose for weeks.

**Independent Test**: on a test career at week 1, run "fired". The run stops at the week the dismissal is written, and opening the game as the owner leads to the fired screen with its offers.

**Acceptance Scenarios**:

1. **Given** a test career early in the regular season, **When** the admin runs "fired", **Then** the team loses every game, the coach is dismissed (at week 7 at the earliest), and the run stops at that week.
2. **Given** the career after that run, **When** its owner opens the game, **Then** the owner is taken to the fired screen and its offers, as after any dismissal.

---

### User Story 3 - A scenario out of reach is said so (Priority: P2)

A scenario may already be out of reach, for example when the team was eliminated, or the regular season is over for "fired". It may also become so during the run, when the team cannot win a game it must win. The page refuses the first case before the run starts. It stops the second with the reason and leaves the career at its last closed week, as any failed run does.

**Why this priority**: without it, a run could play to the end of the season and leave the admin guessing why the screen is not there.

**Independent Test**: on a career whose team is already out of the playoffs, pick "champion". The page refuses it and says where the career stands.

**Acceptance Scenarios**:

1. **Given** a career whose team is already eliminated, or was not seeded, **When** the admin picks any playoff scenario, **Then** the page refuses it and says why.
2. **Given** a career past its regular season, **When** the admin picks "fired", **Then** the page refuses it.
3. **Given** a run whose steered game ends without the needed result after every allowed attempt, **When** that happens, **Then** the run stops, the career stays at the last closed week with no game in progress, the mark is lifted, and the page names the week and the reason.
4. **Given** a run that reached the end of the regular season with the team unseeded, or with the 1 seed for a Wild Card scenario, **When** the playoffs start, **Then** the run stops and says so.
5. **Given** a "fired" run, **When** the regular season closes with no dismissal, **Then** the run stops and says the coach was not dismissed.

---

### Edge Cases

- A dismissal during a playoff scenario run. It can only come in a regular-season week (Findings 7), for example when losses for a Wild Card seed come together. The run stops at that week and says the coach was dismissed.
- The team has a bye week, or the 1 seed's Wild Card bye in a later-round scenario. The week closes and the run moves on.
- A tie in a steered regular-season game does not count as the needed win or loss. It is one more attempt.
- The career's owner has an open dismissal. No scenario is offered until an offer is accepted.
- A scenario run on a career already in the playoffs, with the team still alive, steers only the remaining games.
- "Alive in round R" when the career already stands at round R, with the team's game not played: the scenario is already reached, and the page says so instead of running.
- The admin cancels or abandons a scenario run. It ends like a calendar run (RED-96 FR-007), and games already played keep their results.
- The career's season is completed. Scenarios are refused; the admin first runs "start of the next season".

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Admins MUST be able to pick a scenario as the run's target, besides the calendar targets: alive in a playoff round (Wild Card, Divisional, Conference, Super Bowl), eliminated in a playoff round (the same four), champion, or fired. That is ten scenarios. "Missed the playoffs" is not one of them (Clarifications).
- **FR-002**: Scenarios MUST be offered only on test careers, owned by an admin (`ownerIsAdmin`). A career of any other player keeps the calendar targets only, and the server MUST refuse a scenario for it, with or without the owner's confirmation (RED-96 FR-009).
- **FR-003**: Only the career team's own games MUST be steered. Every other game of the season MUST be played as in normal play, so standings and seeding follow from real results.
- **FR-004**: A steered game MUST still be played by the engine, through the same path as the team's game in a calendar run (kickoff, then played out). It MUST end with a full play-by-play, a box score and player stats that match its final score. No score is ever written by hand, and no roster or rating is changed for the run.
- **FR-005**: The result MUST be steered by choosing the seed the team's game is played with. The run tries variations of the game's seed until one ends as the scenario needs (a win or a loss), up to a fixed number of attempts. An attempt that ends wrong MUST leave no trace: no plays, stats, records, trust, news or score of it stay. The game MUST keep the variation it was played with, so it still replays from its seed (constitution IV).
- **FR-006**: Normal play MUST keep today's seeds. Every game not steered by an admin scenario run (the Central, live games, calendar runs, other careers, the week's other games) MUST be played exactly as before, so the seeded game suites do not change.
- **FR-007**: Which result each game needs:
  - Playoff scenarios: enough regular-season games are won for the team to be seeded. For a Wild Card scenario (alive in or eliminated in the Wild Card), the team MUST finish with a seed from 2 to 7, so some games are lost. Those losses MUST be spread so they do not put the coach at risk of the losing-streak rule. For later rounds, any seed is fine. Then every playoff game before R is won; for "eliminated in R" the game of R is lost; for "champion" every playoff game is won. Which regular-season games, and how many, is a plan decision.
  - "Fired": every game of the team is lost until a dismissal is written.
- **FR-008**: The run MUST stop where each scenario is seen:
  - "alive in R": before the team's game of round R;
  - "eliminated in R": right after round R closes;
  - "champion": when the season is completed;
  - "fired": at the week the first dismissal is written, whatever its reason.
- **FR-009**: A scenario already out of reach MUST be refused before the run starts, saying where the career stands. That covers: the team eliminated or unseeded once the playoffs started; round R already played for "alive in R" or "eliminated in R"; the season completed; the regular season over for "fired"; an open dismissal. A scenario that becomes unreachable during the run MUST stop the run as a failure, with the week and the reason, and leave the career usable at its last closed week (RED-96 FR-008). That covers: attempts exhausted; the team unseeded at the playoffs, or the 1 seed for a Wild Card scenario; a dismissal in a playoff scenario; the regular season closed with no dismissal for "fired".
- **FR-010**: A scenario run MUST keep everything RED-96 guarantees: the career marked while it runs, the owner locked out, the mark lifted when the run ends, fails, is cancelled or lapses. No server call may take more than a third of the platform's function time limit, attempts included. When a week's attempts do not fit in one call, they MAY be spread over several calls, and the week closes only once the needed result is in.
- **FR-011**: The screen MUST offer the scenarios next to the calendar targets and show the run's end: the scenario reached, or the reason it was not, as in the artboards (Design source). The progress list, the career header and the owner confirmation stay as RED-96 built them. Messages are in Portuguese, like the rest of the screen.
- **FR-012**: Calendar runs MUST behave as today. Steering, the stop on a dismissal and the new refusals apply only to scenario runs.
- **FR-013**: Each scenario MUST have an automated test that takes a test career to it and checks what the scenario's screens read: the seed, the round results and `playoffFinish`, the champion, or the open dismissal and its offers. A test MAY cover several scenarios with one run when one stop point is on the way to the next (for example, alive in the Divisional on the way to champion).

### Key Entities

- **Scenario**: a target of a fast-forward run given as a result instead of a calendar point: alive in round R, eliminated in round R, champion, or fired. It is kept in the run's mark (`careers.fast_forward`) like a calendar target, with no migration.
- **Steered game**: one of the career team's games played during a scenario run with a seed variation chosen for its result. It keeps that variation, so it replays from its seed.
- **Seed variation**: a number added to how a game's seed is derived. No variation means today's seed. Where it is kept is a plan decision (Findings 4).

## Measurement _(mandatory)_

- **Events**: no new event. `admin_career_fast_forwarded` (RED-96, sent by `sendRunEnded.ts`) changes:
  - `target` gains the value `scenario`;
  - new `scenario`: the scenario and its round (`alive_wild_card` … `alive_super_bowl`, `eliminated_wild_card` … `eliminated_super_bowl`, `champion`, `fired`), null for a calendar target;
  - new `steered_games`: how many of the team's games had their result steered;
  - new `attempts`: the seed variations tried in all, to size the attempt limit.

  `outcome` keeps its values; an unreachable scenario is `failed`.

- **Features**: none. It is an admin tool, not part of the game.
- **Dashboards**: none. The event stays `offDashboard` for the reason RED-96 gave: the dashboards filter admin accounts out, and the event is read in PostHog's event list when auditing. No chart changes, so `/finish-issue` does not need `/sync-dashboards`.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Every scenario of the list (alive in each of the four rounds, eliminated in each of the four rounds, champion, fired) is reached from week 1 of a test career, each proved by an automated test.
- **SC-002**: In every steered game, the box score's points and the play-by-play's scoring plays add up to the game's final score.
- **SC-003**: The seeded game snapshot (`seededLiveGame.test.ts`) and the seeded simulation suites (`jobSecurity.simulation.test.ts`, `seasonNews.simulation.test.ts`, the fast-forward tests) do not change.
- **SC-004**: No server call of a scenario run takes more than a third of the platform's function time limit, attempts included.
- **SC-005**: A scenario already out of reach is refused before any week is played, in every refusal case of FR-009.
- **SC-006**: A failed attempt leaves nothing behind: after a run, the team's game count, plays and player stats match the games it played.

## Assumptions

- **Player notes**: none. No player sees this tool, so the spec stays out of the game's "What's new".
- **Home highlight**: none.
- Each career plays in its own league: its seasons belong to it (`seasons.career_id`). Steering a test career's games touches no other career's season.
- Winning every regular-season game qualifies the team. How many games a Wild Card scenario drops, and which, is a plan decision.
- The dismissal rules of RED-14 do not change: "fired" reaches the dismissal by losing, not by writing trust values. The dismissal's week depends on the trust model (Findings 6).
- The number of attempts per steered game is a plan decision, sized so a weak team can still win a game within FR-010's limit.
- Since an account has one active career, an admin tests several scenarios one after the other, deleting the career between them with RED-134's restart, or with more than one admin account locally.
- The owner's open questions were answered unattended with the proposed defaults (Clarifications). If he answers otherwise, the spec is amended before the code changes.
