# Feature Specification: AI Teams Fire Their Coaches

**Linear**: RED-115 (https://linear.app/redzonegame/issue/RED-115/demissao-dos-tecnicos-dos-outros-times)

**Feature Branch**: `lpansarini/red-115-demissao-dos-tecnicos-dos-outros-times`

**Created**: 2026-11-28

**Status**: Draft (clarified unattended on 2026-11-28; the owner confirms the decisions below)

**Input**: User description: "RED-115: Demissão dos técnicos dos outros times. The AI teams fire their coach when the season goes badly, with RED-14's Black Monday rule; a firing becomes news; a team that fired its coach can make an offer to the player's coach."

## Original Issue

**RED-115: Demissão dos técnicos dos outros times**

Project: Modo Carreira · Labels: Feature · Milestone: none · no comments.

The description is copied below as it stands in Linear, including the drafted spec in its collapsible section. That draft is the basis of this spec; where the code read on 2026-11-28 says otherwise, "Findings in the code" and the Clarifications correct it.

> ## Contexto
>
> A [RED-14](https://linear.app/redzonegame/issue/RED-14/cargo-confianca-do-dono-da-torcida-e-do-vestiario-demissao-e-propostas) criou a confiança, a demissão e as propostas só para o técnico do jogador. A spec 014 deixou para uma issue seguinte a demissão dos técnicos dos outros times e a notícia da demissão.
>
> ## Escopo
>
> - Os times da IA demitem o técnico quando a temporada vai mal, com a regra da Black Monday da [RED-14](https://linear.app/redzonegame/issue/RED-14/cargo-confianca-do-dono-da-torcida-e-do-vestiario-demissao-e-propostas).
> - A demissão vira notícia.
> - Um time que demitiu pode fazer uma proposta ao técnico do jogador.
>
> ## Pronto quando
>
> - Times da IA demitem técnicos e isso aparece nas notícias, com teste.
>
> ## Perguntas em aberto
>
> 1. Is the player's own dismissal (mid-season and Black Monday) also a Coaching news item? — proposed default: yes, one item with importance 3, worded like the AI items and marked as the player's team, so the feed tells the whole league's story.
> 2. Which careers get one, and how many? — proposed default: one offer, only when the career's job score is 50 or more (Stable or Secure); a coach under pressure is not courted
> 3. When does the move happen? — proposed default: when the season ends (its last playoff game is played), before the offseason, so the player finishes his current team's season and runs the new team's renewals, draft and market
>
> +++ Spec (Spec Kit, 115-ai-coach-dismissals)
>
> ### Design source
>
> Artboards on the Design canvas "Redzone Boss Admin", page "Carreira" (to be drawn and shown to the owner before `/speckit-plan`): `HqJobOffer` (the Central block that shows a waiting offer, 1440 px), `HqJobOfferPhone` (400 px), `JobOffer` (the screen to read and answer it) and `JobOfferPhone`. They start from the existing `Fired` artboard's offer card, since an offer reads the same with or without a dismissal.
>
> The firing news item uses the existing news card and the news page's filters gain one type, drawn like the current ones; neither needs a new artboard.
>
> ### User Scenarios & Testing
>
> #### User Story 1 - The league fires coaches on Black Monday (Priority: P1)
>
> When the regular season closes, each AI team judges its coach with the same Black Monday rule the player's coach faces (RED-14): the season's results move an owner, fans and locker room trust game by game from the starting value, and a team whose job score or owner's trust ends under the lines for its goal fires its coach. A few teams change coach every season; a good season keeps the coach.
>
> **Why this priority**: It is the point of the issue. The news and the offer both start from a firing.
>
> **Independent Test**: Simulate a full regular season of a career and close its last week: some AI teams have fired their coach, each for a reason the rule gives, and the career's own team is judged only by its own RED-14 rule.
>
> **Acceptance Scenarios**:
>
> 1. **Given** an AI team whose season ends with a job score under 30, **When** the week that closes the regular season is closed, **Then** that team fires its coach on Black Monday.
> 2. **Given** an AI team with a goal of "Make the playoffs" or higher and an owner's trust under 20 at the end of the regular season, **When** the week closes, **Then** that team fires its coach.
> 3. **Given** an AI team whose season stays above both lines, **When** the week closes, **Then** it keeps its coach.
> 4. **Given** any week before the one that closes the regular season, **When** it closes, **Then** no AI team fires its coach.
> 5. **Given** the career's own team, **When** the regular season closes, **Then** the AI rule does not judge it; only the player's RED-14 rule does, from the player's recorded trust.
>
> ---
>
> #### User Story 2 - A firing is news (Priority: P1)
>
> Every firing is a news item of a new "Coaching" type, in the week that closes the regular season. The item names the team, its record, the goal it missed and the reason, and appears on the Central and on the news page like any other item. The news page can filter by this type.
>
> **Why this priority**: The issue's "done when" is that firings show in the news. Without it the player never learns a firing happened.
>
> **Independent Test**: Close the last regular week of a simulated season: the news has one Coaching item per firing, no more, and filtering the news page by Coaching lists exactly those items.
>
> **Acceptance Scenarios**:
>
> 1. **Given** three AI teams fired their coach, **When** the player opens the news page, **Then** it shows three Coaching items in that week, each naming its team, record and reason.
> 2. **Given** the week is closed a second time, **When** the news is written again, **Then** no firing item is repeated.
> 3. **Given** a closing week that already has many items, **When** firings happen, **Then** every firing still has its item; the week's limit on other news does not hide one.
> 4. **Given** the news page, **When** the player picks the Coaching filter, **Then** only firing items are listed.
>
> ---
>
> #### User Story 3 - A team that fired its coach offers the job to the player (Priority: P2)
>
> A team that just fired its coach can offer the job to the player's coach while he still has his own. The player sees the offer on the Central, with the same facts as an offer after a dismissal (the team, its roster strength, its record, the goal it would set), and accepts or declines it. Declining keeps everything as it is; accepting moves the career to that team for the next season.
>
> **Why this priority**: The issue asks for it and it makes a good season worth something beyond keeping the job, but the firings and their news (P1) stand without it.
>
> **Independent Test**: With a career whose job status is Stable or better on a Black Monday where an AI team fired its coach, an offer waits on the Central; accepting it makes the career that team's coach for the next season, and declining removes it with nothing changed.
>
> **Acceptance Scenarios**:
>
> 1. **Given** a Black Monday with firings and a career whose job score is 50 or more, **When** the week closes, **Then** one offer from a team that fired its coach waits for the player.
> 2. **Given** a career whose job score is under 50, or a Black Monday with no firing, **When** the week closes, **Then** no offer is made.
> 3. **Given** a waiting offer, **When** the player declines it, **Then** it disappears and the career keeps its team, trust and goal.
> 4. **Given** a waiting offer, **When** the player accepts it, **Then** the career's team becomes the offered team at the moment FR-012 sets, the old team plays on without the player, and the next season's goal and trust are the new team's.
> 5. **Given** the player himself is dismissed on that Black Monday, **When** the week closes, **Then** he gets RED-14's offers after a dismissal, not this one.
>
> ---
>
> #### Edge Cases
>
> - Closing the same week twice fires no coach twice, writes no item twice and makes no second offer.
> - A bye in the last regular week does not stop Black Monday: the team is judged on the games it played.
> - A team that reached the playoffs is judged by the same rule; the thresholds make that firing rare, and it is not exempted, as the player's coach is not.
> - The career's team is never judged by the AI rule, even after the player moved to it from an offer.
> - An AI team's coach starts every season at the starting trust: a coach kept on Black Monday carries nothing into the next season, and a team that fired its coach has a new, unnamed coach the next season.
> - An offer not answered by the time the season ends expires and changes nothing.
> - The admin fast forward never accepts an offer for the player; it lets it expire.
> - Careers whose regular season closed before this feature have no firings and no firing news; nothing is written backwards.
>
> ### Requirements
>
> #### Functional Requirements
>
> - **FR-001**: When the week that closes the regular season is closed, the system MUST judge every team but the career's own with RED-14's Black Monday rule: fired when the job score at the end of the regular season is under 30, or the owner's trust is under 20 with a goal of "Make the playoffs" or higher.
> - **FR-002**: An AI team's trust MUST come from its regular season's results through RED-14's game rules (the result, the margin, the opponent's strength, home, the streak and the goal from its roster strength rank), starting at the new career value (60) each season.
> - **FR-003**: No AI team MUST fire its coach in any other week, and RED-14's mid-season streak rule MUST NOT apply to AI teams.
> - **FR-004**: Each firing MUST be recorded with the season, the team, the week, the reason (job score or owner), the record, the goal and the final trust, once per team and season.
> - **FR-005**: Each firing MUST make one news item of a new type, "Coaching", in the week that closes the regular season, naming the team, its record, the missed goal and the reason, with no coach's name.
> - **FR-006**: Firing items MUST have importance 2, MUST NOT be counted against the week's limit on other news, and MUST be written once however many times the week is closed.
> - **FR-007**: The news page MUST offer "Coaching" as a filter, and the Central and the news page MUST show the items like any other type.
> - **FR-008**: \[NEEDS CLARIFICATION: Is the player's own dismissal (mid-season and Black Monday) also a Coaching news item? — proposed default: yes, one item with importance 3, worded like the AI items and marked as the player's team, so the feed tells the whole league's story.\]
> - **FR-009**: On a Black Monday with at least one firing, a career who was not dismissed MUST receive an offer from a team that fired its coach, chosen by seed so the same season always gives the same offer, \[NEEDS CLARIFICATION: which careers get one, and how many? — proposed default: one offer, only when the career's job score is 50 or more (Stable or Secure); a coach under pressure is not courted\].
> - **FR-010**: The offer MUST show the same facts as an offer after a dismissal (team, roster strength rank, record, goal), MUST be shown on the Central while it waits, and MUST be answered by accepting or declining.
> - **FR-011**: Declining MUST remove the offer and change nothing else. An offer not answered when the season ends MUST expire.
> - **FR-012**: Accepting MUST move the career to the offered team \[NEEDS CLARIFICATION: when does the move happen? — proposed default: when the season ends (its last playoff game is played), before the offseason, so the player finishes his current team's season and runs the new team's renewals, draft and market\], and the new team's next season MUST start the three trusts at the new career value (60).
> - **FR-013**: An offer while employed MUST NOT block playing or advancing a week, unlike an offer after a dismissal.
> - **FR-014**: The rules (who is judged, the trust replay, the offer's condition and choice) MUST be pure functions with named thresholds the tests read, reusing RED-14's thresholds and game rules instead of copying them.
> - **FR-015**: The migrations MUST be safe for the previous release running on the new schema: only new tables or nullable and defaulted columns.
>
> #### Key Entities _(include if feature involves data)_
>
> - **Coach firing**: an AI team let its coach go on a season's Black Monday, with the week, the reason, the record, the goal and the final trust.
> - **Coaching news item**: a news item of the new type, about one firing.
> - **Offer while employed**: a team that fired its coach offers the job to the player's coach, who still has his own; it waits, then is accepted, declined or expired.
>
> ### Measurement
>
> - **Events**: `league_coaches_fired` (server; once per career's Black Monday that fired at least one AI coach, with the number of AI firings and how many were for the owner's trust), `employed_offer_made` (server; the offering team's strength rank gap with the career's team, the player's job score), `employed_offer_answered` (server; answer `accepted`, `declined` or `expired`, strength rank gap). The existing `news_filtered` covers the Coaching filter through its `type`.
> - **Features**: `central.job_offer` in `feature_used`, when the player opens an offer from the Central.
> - **Dashboards**: on the engagement dashboard, AI firings per Black Monday, offers by answer, and accepted offers by strength rank gap.
> - **Why**: it tells the owner whether the league's firings land in a believable band and whether players take a better job when one comes, which decides whether named coaches and a coaching market are worth building.
>
> ### Success Criteria
>
> #### Measurable Outcomes
>
> - **SC-001**: Over simulated regular seasons, AI teams fire on average 3 to 8 coaches per Black Monday, as the NFL changes about that many head coaches a year; the automated test guards 1 to 12 for one simulated season, since one season is noisy.
> - **SC-002**: A team that loses every game is fired on Black Monday in 100% of runs; a team that wins every game in none.
> - **SC-003**: Every firing has exactly one Coaching item, and closing the week again adds nothing.
> - **SC-004**: A career with a Stable job on a Black Monday with firings sees an offer, accepts it and is that team's coach when the next season opens, without leaving the game.
> - **SC-005**: Judging the 31 AI teams adds at most one read of the season's games and one of the roster strength ranks to the closing week, however many games were played.
>
> ### Assumptions
>
> - AI teams have no coach as an entity: no name, no history, no contract. A firing is told about the team ("Chicago fires its head coach"), and named coaches are a separate feature.
> - "RED-14's Black Monday rule" is the dismissal rule and thresholds in the job rules, unchanged. If the AI rate falls outside SC-001's band, the plan raises it as a question instead of giving AI teams their own thresholds.
> - The AI trust needs no stored game-by-game history: it can be rebuilt from the regular season's results when the season closes, as the RED-14 simulation test already does for all 32 teams.
> - A fired AI team plays the rest of its season (the playoffs, if any) and the next one exactly as before; the firing changes no simulation odds.
> - RED-14's offers after a dismissal stay as they are; the teams that fired their coach are not added to that list.
> - The offer threshold is a first guess to tune by playing, kept in a named value like RED-14's.
> - The offer waits on a Central block that links to an offer screen built from the Fired screen's offer card, as the Design source lists.
>
> +++

## Clarifications

### Session 2026-11-28

The owner was away. The three open questions of the issue were decided unattended with the proposed default, and one correction to the draft was made from the code. The owner confirms or changes each one before `/speckit-plan`; if he answers otherwise, the spec is amended before the code changes.

- Q: Is the player's own dismissal (mid-season and Black Monday) also a Coaching news item? → A: Yes. One item with importance 3, worded like the AI items, about the player's team; the feed already marks an item about the career's team (`yours` in `toHubNewsItem.ts`), so no new marker is added (FR-008). Decided unattended with the proposed default; owner to confirm.
- Q: Which careers get an offer, and how many? → A: One offer, only when the career is not dismissed and its job score after the closing week is 50 or more (`STATUS_FROM.STABLE`: Stable or Secure). A coach under pressure is not courted (FR-009). Decided unattended with the proposed default; owner to confirm.
- Q: When does the move happen? → A: When the season ends, in the same step that completes it (the Super Bowl is closed), before the offseason opens. The player finishes his current team's season, then runs the new team's renewals, draft and market (FR-013). Decided unattended with the proposed default; owner to confirm.
- Correction to the draft (not an open question): the draft's FR-012 says the new team's trusts start at 60. In the code a coach who takes a new team starts every trust at `JOB_START.NEW_TEAM` (50): `acceptJobOffer.ts` writes it and the Fired screen's offer card says "Starts at 50". The offer here follows the same rule: 50 on the new team. The AI replay of FR-003 starts at 60 (`JOB_START.NEW_CAREER`), as the RED-14 simulation test does for all 32 teams. Decided unattended, taking the existing rule; owner to confirm.
- Decided unattended, most conservative reading, owner to confirm: an accepted offer is final, as an accepted offer after a dismissal is; a Central row for a waiting offer joins the Central's agenda (RED-140), so it shows with the other things that need a decision.
- Q: Q1, when does the career move to the offered team? → A: In the transaction that completes the season (the Super Bowl is closed), as the spec first read FR-013, so the player runs the new team's renewals, draft and market. A first unattended answer put the move at the top of `runOffseason`; review round 1 reversed it, because the renewals the player decided before `runOffseason` are for the old team, so `planCoachExpirations` would free every new-team player with one contract year left. The cost is that the season's honors and bracket, read with the career's team after the completion, show the new team; the season card is made from the team the request started with. Decided by the reviewer; owner to confirm.
- Q: Q2, SC-001's band? → A: Accept the measured rate of about 8 AI firings per Black Monday with RED-14's thresholds unchanged. SC-001's band becomes 3 to 10; the automated test keeps guarding 1 to 12. Decided unattended; owner to confirm.

## Design source

Artboards on the Design canvas "Redzone Boss Admin", page "Carreira", named by the drafted spec in the issue. They are drawn and shown to the owner before `/speckit-plan`:

- `HqJobOffer`: the Central block that shows a waiting offer, 1440 px.
- `HqJobOfferPhone`: the same block at 400 px.
- `JobOffer`: the screen to read and answer the offer, 1440 px.
- `JobOfferPhone`: the same screen at 400 px.

All four start from the existing `Fired` artboard's offer card (`packages/website/game/screens/firedScreen/components/offerCard/offerCard.tsx`: team, roster rank, record, "Starts at", the goal the owner would set), since an offer reads the same with or without a dismissal. Two states have to be drawn on the offer artboards: waiting (Take the job / Decline) and accepted (the move comes when the season ends).

The firing news item uses the existing news card, and the news page's filters (`newsFilters.tsx`) gain one chip, "Coaching", drawn like the current ones; neither needs a new artboard. The agenda row for a waiting offer uses the agenda card's link row as it is.

## Findings in the code

Read on 2026-11-28 on `origin/main` (`ea8d3430`). Paths are under `packages/` unless noted.

1. **Black Monday is decided in one place.** `league/src/services/season/advanceSeasonWeek.ts` closes a week inside one transaction: `generateWeekNews`, then `recordWeekJob`, `recordWeekPress`, and last `advanceSeasonStage`, which turns the regular season into the playoffs (`startPlayoffs`) on the week that closes it. `recordWeekJob` (`league/src/services/job/recordWeekJob.ts`) judges only the career's team and returns at once when the career is not active or already has an open dismissal. The AI judging has to run in the same transaction, after `recordWeekJob` and before `advanceSeasonStage`, and must not depend on what `recordWeekJob` did.
2. **The rule mixes two dismissals.** `dismissalReason` (`league/src/domains/job/dismissalRule/dismissalRule.ts`) checks the losing-streak rule first, then, on the closing week, Black Monday: job score under `BLACK_MONDAY_SCORE_UNDER` (30), or owner trust under `BLACK_MONDAY_OWNER_UNDER` (20) with a goal of `contend` or `playoffs`. The streak rule must not reach AI teams, so the Black Monday half has to be one function both callers use (FR-002). Thresholds live in `jobThresholds.ts`.
3. **The trust of any team can be replayed.** `applyGame` (`gameTrust.ts`) needs the result, home, own and opponent rank, wins and games before, the expected win rate and the streak. `jobSecurity.simulation.test.ts` already replays the regular season of all 32 teams through it from 60, with `loadTeamStrength` ranks, `goalForRank` and `expectedWinRate`. The AI judging does the same from the season's completed regular games, with no stored game-by-game history.
4. **The player's own offers are bound to a dismissal.** `career_job_offers.dismissal_id` is not null (`database/src/schema/careerJob.ts`), and `verifyPlayer.ts` sets `career.dismissed` from any open `career_dismissals` row, which sends every screen to the Fired screen. An offer to an employed coach therefore needs its own table; a dismissal row would lock the player out of the game.
5. **News is easy to extend.** `league_news.type` is plain text (`database/src/schema/leagueNews.ts`); the kinds are `NEWS_TYPES` in `shared/src/types/news.ts`, labelled in `website/game/lib/news/newsTypeLabels.ts` (both records are typed by `NewsType`) and drawn as filter chips by `newsFilters.tsx`. `insertNews` skips an item whose `dedupe_key` exists. `buildWeekNews` keeps at most `MAX_NEWS_PER_WEEK` (12) items, so firing items must not pass through it. `news_filtered` already carries `type`.
6. **The move at the end of the season has one door.** `closePlayoffRound.ts` sets the season `completed` and returns `season_completed`; `advanceSeasonWeek` is the only caller on the player's path and on the admin fast forward (`fastForwardWeek.ts`). `runOffseason.ts` reads `careers.team_id` for the coach's renewals and the market, so the move must be done before it. `acceptJobOffer.ts` shows how a move is written: `careers.team_id`, plus the new team's season goal with `startTrust` 50.
7. **The offer's choice has a seeded model.** `offerChoice.ts` picks the offers of a dismissal from a seeded hash, so the same dismissal always gives the same list. A single seeded pick follows it.
8. **The Central already lists what needs a decision.** The agenda (`website/game/server/data/hub/agenda/agendaRules.ts`, RED-140) is an ordered list of rules; `jobItem` warns of the job under pressure. A new rule enters without changing the card.
9. **A career's rows are removed with it.** `deleteJobAndPressRows.ts` and `deleteSeasonRows.ts` list the job and news tables; a new table has to be listed there.
10. **Not verified.** The issue's band of 3 to 8 firings per season could not be measured here. The RED-14 test's band for the whole league is 3% to 38% of the coaches (1 to 12), and it counts streak dismissals too.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The league fires coaches on Black Monday (Priority: P1)

When the regular season closes, each AI team judges its coach with the same Black Monday rule the player's coach faces (RED-14). The season's results move the owner, fans and locker room trust game by game from the starting value. A team whose job score ends under 30, or whose owner's trust ends under 20 with a goal of "Make the playoffs" or higher, fires its coach. A few teams change coach every season; a good season keeps the coach.

**Why this priority**: It is the point of the issue. The news and the offer both start from a firing.

**Independent Test**: Simulate a full regular season of a career and close its last week. Some AI teams have fired their coach, each for a reason the rule gives, and the career's own team is judged only by RED-14's rule.

**Acceptance Scenarios**:

1. **Given** an AI team whose season ends with a job score under 30, **When** the week that closes the regular season is closed, **Then** that team fires its coach.
2. **Given** an AI team with a goal of "Make the playoffs" or higher and an owner's trust under 20 at the end of the regular season, **When** the week closes, **Then** that team fires its coach.
3. **Given** an AI team whose season stays above both lines, **When** the week closes, **Then** it keeps its coach.
4. **Given** any week before the one that closes the regular season, **When** it closes, **Then** no AI team fires its coach, whatever its streak.
5. **Given** the career's own team, **When** the regular season closes, **Then** the AI rule does not judge it; only RED-14's rule does, from the player's recorded trust.

---

### User Story 2 - A firing is news (Priority: P1)

Every firing is a news item of a new "Coaching" type, in the week that closes the regular season. The item names the team, its record, the goal it missed and the reason, and appears on the Central and on the news page like any other item. The news page can filter by this type. The player's own dismissal is one of these items too.

**Why this priority**: The issue's "done when" is that firings show in the news. Without it the player never learns a firing happened.

**Independent Test**: Close the last regular week of a simulated season. The news has one Coaching item per firing, no more, and filtering the news page by Coaching lists exactly those items.

**Acceptance Scenarios**:

1. **Given** three AI teams fired their coach, **When** the player opens the news page, **Then** it shows three Coaching items in that week, each naming its team, record and reason.
2. **Given** the week is closed a second time, **When** the news is written again, **Then** no firing item is repeated.
3. **Given** a closing week that already has the full 12 other items, **When** firings happen, **Then** every firing still has its item.
4. **Given** the news page, **When** the player picks the Coaching filter, **Then** only firing items are listed.
5. **Given** the player's coach is dismissed (mid-season or on Black Monday), **When** the week closes, **Then** one Coaching item of importance 3 tells it, worded like the others, and it shows as an item about the player's team.

---

### User Story 3 - A team that fired its coach offers the job to the player (Priority: P2)

A team that fired its coach on Black Monday can offer the job to the player's coach while he still has his own. The player sees the offer on the Central, with the same facts as an offer after a dismissal (the team, its roster strength, its record, the goal it would set), and takes it or declines it. Declining keeps everything as it is. Taking it moves the career to that team when the season ends.

**Why this priority**: The issue asks for it and it makes a good season worth something beyond keeping the job, but the firings and their news (P1) stand without it.

**Independent Test**: With a career whose job status is Stable or better on a Black Monday where an AI team fired its coach, an offer waits on the Central. Taking it makes the career that team's coach when the next season opens; declining removes it with nothing changed.

**Acceptance Scenarios**:

1. **Given** a Black Monday with at least one AI firing and a career whose job score is 50 or more, **When** the week closes, **Then** one offer from a team that fired its coach waits for the player.
2. **Given** a career whose job score is under 50, or a Black Monday with no AI firing, **When** the week closes, **Then** no offer is made.
3. **Given** a waiting offer, **When** the player declines it, **Then** it disappears and the career keeps its team, trust and goal.
4. **Given** a waiting offer, **When** the player takes it, **Then** the Central says the move comes when the season ends, the player keeps playing the current team's season, and the career's team becomes the offered team when the season is completed, before the offseason.
5. **Given** the player himself is dismissed on that Black Monday, **When** the week closes, **Then** he gets RED-14's offers after a dismissal, not this one.
6. **Given** an offer nobody answered, **When** the season is completed, **Then** it expires and nothing changes.
7. **Given** a waiting offer, **When** the player plays or advances a week, **Then** nothing is blocked.

---

### Edge Cases

- Closing the same week twice fires no coach twice, writes no item twice and makes no second offer.
- A bye in the last regular week does not stop Black Monday: AI teams are judged on the games they played.
- A team that reached the playoffs is judged by the same rule; the thresholds make that firing rare, and it is not exempted, as the player's coach is not.
- The career's team is never judged by the AI rule, even on a Black Monday where RED-14's rule dismissed it, so its firing has one item, not two.
- An AI team's coach starts every season at the starting trust: a kept coach carries nothing into the next season, and a team that fired its coach plays the next season as before.
- The admin fast forward never takes an offer for the player; the offer expires when the season is completed.
- A season with no career (the base season) is not judged and writes no firing.
- Careers whose regular season closed before this feature have no firings and no firing news; nothing is written backwards.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: When the week that closes the regular season is closed, the system MUST judge every team of the career's season but the career's own with RED-14's Black Monday rule, in the same transaction as the week's close and before the playoffs are made. It MUST judge them whatever the career's own state (dismissed or not).
- **FR-002**: The Black Monday rule (job score under `BLACK_MONDAY_SCORE_UNDER`, or owner's trust under `BLACK_MONDAY_OWNER_UNDER` with a goal of `contend` or `playoffs`) MUST be one pure function used by both RED-14's `dismissalReason` and the AI judging, reusing the named thresholds. RED-14's streak rule MUST NOT apply to AI teams, and RED-14's behaviour for the player's coach MUST NOT change.
- **FR-003**: An AI team's trust MUST be replayed from its completed regular season games through `applyGame`, in week order, from `JOB_START.NEW_CAREER` (60), with the goal and expected win rate from its roster strength rank (`loadTeamStrength`, `goalForRank`, `expectedWinRate`) and no press effects. The judging MUST read the season's games once and the ranks once, however many teams it judges.
- **FR-004**: Each firing MUST be stored once per team and season, with the season, team, week, reason (job score or owner), record, goal and final trust. A second close of the same week MUST add none.
- **FR-005**: Each AI firing MUST make one news item of a new type "Coaching" (`coaching`), in the week that closes the regular season, naming the team, its record, the goal it missed and the reason, with no coach's name (AI teams have none).
- **FR-006**: AI firing items MUST have importance 2, MUST NOT pass through `buildWeekNews` and so MUST NOT count against the week's limit on other news, and MUST be written once however many times the week is closed.
- **FR-007**: The news page MUST offer "Coaching" as a filter chip, the type MUST have a label like the others, and the Central and the news page MUST show the items like any other type.
- **FR-008**: The player's own dismissal (RED-14's mid-season streak rule and Black Monday) MUST make one Coaching item of importance 3 in the week it happens, worded like the AI items and about the player's team, once however many times the week is closed.
- **FR-009**: On a Black Monday with at least one AI firing, a career that was not dismissed and whose job score after the closing week is at least `STATUS_FROM.STABLE` (50) MUST receive one offer from a team that fired its coach. The team MUST be chosen by a seeded pick over the teams that fired (the career and season in the seed), so the same season always gives the same offer. No other career gets one.
- **FR-010**: The offer MUST be stored apart from RED-14's dismissals and offers, once per career and season, with the offered team, its roster strength rank, its record, the goal it would set, and its answer (taken, declined or expired). It MUST NOT set the career's `dismissed` state.
- **FR-011**: A waiting offer MUST show on the Central in a block with the same facts as an offer after a dismissal (team, roster strength rank, record, goal, "Starts at 50"), link to a screen to read and answer it, and show as one row of the Central's agenda. The player MUST be able to take it or decline it, once.
- **FR-012**: Declining MUST remove the offer from the Central and change nothing else. Taking it MUST keep the career on its team until the season ends; the Central MUST say that the move is waiting. A taken offer MUST NOT be taken back.
- **FR-013**: When the season is completed, in the same transaction, a taken offer MUST move the career to the offered team and an unanswered offer MUST expire, so the renewals, the draft and the market of that offseason are the new team's. The new team's next season MUST start the three trusts at `JOB_START.NEW_TEAM` (50), as a move after a dismissal does.
- **FR-014**: A waiting offer MUST NOT block playing a game or advancing a week.
- **FR-015**: The rules (who is judged, the trust replay, the offer's condition and its choice) MUST be pure functions with named thresholds the tests read, reusing RED-14's thresholds and game rules instead of copying them.
- **FR-016**: The new tables MUST be removed with the career's other job rows (`deleteJobAndPressRows.ts`, `deleteSeasonRows.ts`).
- **FR-017**: The migrations MUST be safe for the previous release running on the new schema: new tables only, nothing dropped or made stricter on an existing one.
- **FR-018**: The measurement in the next section MUST ship with the feature.

### Key Entities _(include if feature involves data)_

- **Coach firing**: an AI team let its coach go on a season's Black Monday, with the week, the reason, the record, the goal and the final trust.
- **Coaching news item**: a news item of the new type, about one firing, importance 2 for an AI team and 3 for the player's team.
- **Employed offer**: a team that fired its coach offers the job to the player's coach, who still has his own; it waits, then is taken, declined or expired, and a taken one moves the career when the season is completed.

## Measurement _(mandatory)_

- **Events**:
  - `league_coaches_fired` (server): once per career's Black Monday, with the number of AI firings and how many were for the owner's trust. Sent by the `advanceWeek` action from what `advanceSeasonWeek` returns, as `coach_dismissed` is.
  - `employed_offer_made` (server): the offering team's roster strength rank gap with the career's team, and the player's job score.
  - `employed_offer_answered` (server): the answer (`accepted`, `declined` or `expired`) and the strength rank gap. `expired` is sent when the season is completed.
  - `news_filtered` already covers the Coaching chip through its `type`.
  - Each new event is one entry in `eventProperties.ts`, `eventCatalog.ts` and one call.
- **Features**: `central.job_offer` in `featureCatalog.ts`, counted when the player opens the offer from the Central (the block or its agenda row).
- **Dashboards**: on the engagement dashboard (`dashboards/engagementDashboard.ts`), AI firings per Black Monday, offers by answer, and accepted offers by strength rank gap. `catalogCoverage.test.ts` has to pass; `/finish-issue` runs `/sync-dashboards`.
- **Why**: it tells the owner whether the league's firings land in a believable band and whether players take a better job when one comes, which decides whether named coaches and a coaching market are worth building.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Over simulated regular seasons, AI teams fire on average 3 to 10 coaches per Black Monday, as the NFL changes about that many head coaches a year. The automated test guards 1 to 12 for one simulated season, since one season is noisy (constitution II: rates are asserted as bands).
- **SC-002**: A team that loses every game is fired on Black Monday in 100% of runs; a team that wins every game in none.
- **SC-003**: Every firing has exactly one Coaching item, and closing the week again adds nothing.
- **SC-004**: A career with a Stable job on a Black Monday with firings sees an offer, takes it, and is that team's coach when the next season opens, without leaving the game.
- **SC-005**: Judging the 31 AI teams adds at most one read of the season's games and one of the roster strength ranks to the closing week, however many games were played.
- **SC-006**: A career with a waiting offer plays and advances weeks exactly as one without.

## Assumptions

- **Player notes**: the spec has no `**Player notes**: none` line on purpose. Players see the news and the offer, so the title of this spec is the item in the game's "What's new".
- **Home highlight**: none.
- AI teams have no coach as an entity: no name, no history, no contract. A firing is told about the team ("Chicago fires its head coach"); named coaches are a separate feature.
- "RED-14's Black Monday rule" is the dismissal rule and thresholds in the job rules, unchanged. If the AI rate falls outside SC-001's band, the plan raises it as a question instead of giving AI teams their own thresholds.
- The AI trust needs no stored game-by-game history: it is rebuilt from the regular season's results when the season closes, as the RED-14 simulation test already does for all 32 teams.
- A fired AI team plays the rest of its season (the playoffs, if any) and the next one exactly as before; the firing changes no simulation odds and no roster.
- RED-14's offers after a dismissal stay as they are; the teams that fired their coach are not added to that list.
- The offer threshold is a first guess to tune by playing, kept in a named value like RED-14's.
- Taking an offer does not change the player's current-season job: trust, goal and dismissal rules of the current team go on until the season is completed.
- No data fix: nothing is written backwards for seasons closed before this feature.
