# Feature Specification: Injuries in Games

**Linear**: RED-113 (https://linear.app/redzonegame/issue/RED-113/lesoes-nos-jogos)

**Feature Branch**: `lpansarini/red-113-lesoes-nos-jogos`

**Created**: 2026-11-28

**Status**: Draft (clarified unattended on 2026-11-28; the owner confirms the decisions below)

**Input**: User description: "RED-113: Lesões nos jogos. The engine draws injuries during games, with the frequency and duration taken from NFL numbers, deterministic by the seed. The hurt player leaves the game and is out for weeks; the backup takes his place. The roster shows who is hurt and for how long, and the coach can send a player to injured reserve. Injuries to starters become news. Done when players get hurt in games and miss the right weeks, with tests, and the roster and the news show it."

## Original Issue

**RED-113: Lesões nos jogos**

Project: Modo Carreira · Labels: Feature · Milestone: none · no comments.

> ## Contexto
>
> A spec 011 deixou lesões para depois ("injuries … not built yet"). Hoje só existe o status `injured_reserve`, que o técnico marca à mão; o motor nunca machuca ninguém, e um elenco nunca perde um titular durante a temporada.
>
> ## Escopo
>
> - O motor sorteia lesões durante os jogos, com a frequência e a duração tiradas dos números da NFL, de forma determinística pela seed.
> - O jogador lesionado sai do jogo e fica fora por semanas; o reserva entra no lugar.
> - O elenco mostra quem está lesionado e por quanto tempo; o técnico pode mandar para a injured reserve.
> - As lesões dos titulares viram notícia.
>
> ## Pronto quando
>
> - Jogadores se lesionam nos jogos e perdem as semanas certas, com teste, e o elenco e as notícias mostram isso.
>
> ## Perguntas em aberto
>
> 1. Does the coach's own live game show the injury as it happens? — proposed default: yes, one line in the play-by-play and the backup on the field from the next snap; no pause, no popup and no substitution choice for the coach.
> 2. How does IR work? — proposed default: only a player with an open injury can be placed on IR from now on; a player placed on IR stays there at least 4 weeks, as the NFL's minimum, and until his injury heals; players already on IR without an injury keep their status and can be activated as today; the other teams never place anyone on IR.
> 3. What frequency, durations and positions? — proposed default: about 1.1 injuries costing a week or more per team per game; weeks out drawn about 45% one week, 30% two to three, 15% four to eight and 10% for the season; position weights from Lawrence et al. 2015 (WR, TE, DB, RB and LB the most, OL and QB fewer, K and P the least); the player's age and ratings do not change the chance.

The issue's description also carries a collapsible "Spec (Spec Kit, 113-game-injuries)" block with a
full draft. This spec is built on that draft and corrects it where it does not match the code (see
"What the code does today"). The draft is not repeated here.

## Clarifications

### Session 2026-11-28

The owner was away. Each answer below was decided unattended, with the issue's proposed default
unless noted. The owner confirms or changes each one before `/speckit-plan`.

- Q: Does the coach's own live game show the injury as it happens? → A: Yes. One line in the
  play-by-play, and the backup on the field from the next snap. No pause, no popup, no
  substitution choice for the coach (FR-009). Decided unattended; owner to confirm.
- Q: How does IR work? → A: Only a player with an open injury can be placed on IR from now on. A
  player placed on IR stays there at least 4 weeks (the NFL's minimum) and until his injury heals.
  Players already on IR with no injury keep their status and can be activated as today. The other
  teams never place anyone on IR (FR-011, FR-012). Decided unattended; owner to confirm.
- Q: What frequency, durations and positions? → A: About 1.1 injuries costing a week or more per
  team per game. Weeks out drawn about 45% one week, 30% two to three, 15% four to eight and 10%
  for the season. Position weights follow Lawrence et al. 2015: WR, TE, DB, RB and LB the most, OL
  and QB fewer, K and P the least. The player's age and ratings do not change the chance, so the
  existing `injury` (durability) rating stays unused by the draw (FR-002). Decided unattended;
  owner to confirm.
- Q: Who is a "starter" for the news and the analytics? → A: A player in the team's starting
  lineup of that game, the one the game was played with, not the roster's `isStarter` depth chart
  mark. Decided unattended; owner to confirm.
- Q: Does an injury belong to the player or to the career? → A: To the career. Every career has
  its own copy of each player (`careerPlayers`), so the same player can be hurt in one career and
  healthy in another (FR-004). Decided unattended; owner to confirm.
- Q: Can injury stories crowd the week's news? → A: No. Injury stories are capped at 4 per week,
  most important first, inside the existing 12-item cap. SC-003 is read per slot exposure (research
  D15). Decided unattended; owner to confirm.

## Design source

The screens were drawn on the "Redzone Boss Admin" canvas
(https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page "Carreira":

- "Roster · lesões" (`RosterInjuries.dc.html`): the Roster list and grid with an injury chip on
  each hurt player's row and card, and its phone version.
- "Roster · jogador lesionado" (`RosterPlayerInjured.dc.html`): the player modal with the injury,
  the weeks left, the expected return week and "Place on IR", and its phone version.
- "Jogo · lesão no lance a lance" (`LiveInjury.dc.html`): the injury line in the live game's
  play-by-play.

The build follows these boards. The news story reuses the existing news item; no board was drawn
for it. An injury report (a Central block or a page listing the league's injured players) is out of
scope; if the owner wants it, "HQ · bloco de lesões" and its phone version must be drawn first.

## What the code does today

Read on 2026-11-28 on `origin/main` (`24f934d0`):

- **Engine hooks that already exist and do nothing.** `SimulationPlayer.injury` (type, severity,
  `gamesOut`), the `'injury'` and `'substitution'` event types and `SimulationConfig.enableInjuries`
  are declared in `packages/shared/src/types/simulation.ts`. `matchEngine.ts` sets
  `enableInjuries: false` in both of its constructors and nothing reads it. The `injury` rating
  (0 to 99, default 50, `packages/database/src/schema/playerAttributes.ts`) only weighs 2% to 7% in
  the overall rating (`playerOverallRating/config.ts`). The draft did not know any of this.
- **Two simulation paths.** The instant games run through `MatchEngine`
  (`services/instantGame/simulateInstantGame.ts`, used by the `simulateGame` action). The live
  game and the week's other games run through `BackgroundGameSimulationFacade`
  (`services/backgroundGameSimulation/`), which uses the shared play generator.
- **Seeding.** A live game seeds each snap on its own: `seedOf(gameId, snap, variation)`
  (`snapSeed/snapSeed.ts`, `seedForChange`), and an admin scenario run changes `seedVariation`. The
  draft's "draws from the game's own seeded draws" would shift every later draw of the snap. The
  injury draw must use its own generator derived from the same seed with a fixed salt (as
  `liveSketch.ts` does with `SKETCH_SALT`), so the plays before a game's first injury stay as they
  are.
- **Who plays.** Only `status = 'active'` players are read for a game (`loadWeekRosters`,
  `prepareTeamRoster`), so an IR player never plays today. `buildTeamRoster` picks the starters once,
  with `determineStarters`, which exists in two copies (`engine/roster/starterSelector.ts` and
  `league/services/instantGame/determineStarters.ts`) and ignores the `isStarter` mark. The live game
  keeps the rosters with it from the kickoff (`rostersOf(worker)`), so a hurt starter needs the
  starters chosen again and kept with the game's situation.
- **Where a missing starter is replaced.** Only the field sketch does it
  (`domains/playSketch/fieldStarters.ts`, `placePlayers`, with `SLOT_POSITIONS`); the engine's
  `starters` have no such step. The draft said "as the field already does"; that covers only the
  picture.
- **The week's other games.** At the kickoff of the coach's game the other games are decided at
  once and saved (`decideWeekGames`, `saveDecidedPlays`), then shown up to the live clock
  (`revealWeekGames`). An injury in those games exists before it may be seen (FR-010).
- **Closing a week.** `advanceSeasonWeek` (`services/season/advanceSeasonWeek.ts`) runs the week's
  steps in one place (`generateWeekNews`, `recordWeekPress`, `runWeekMarket`, `runWeekTrades`). The
  weeks left of an injury come down there.
- **Roster statuses.** `active`, `inactive`, `injured_reserve`, `practice_squad`
  (`shared/constants/app.ts`, `database/schema/players.ts`). `setPlayerStatus`
  (`game/server/actions/roster/setPlayerStatus.ts`) calls `rosterService.updatePlayerStatus` and
  sends `roster_status_changed` with `status` and `position`. Today any player can go to IR, hurt or
  not (`playerActionOptions.ts`: "Move to injured reserve"). The Roster has the Injured Reserve tab
  and count (`rosterScreen.tsx`, `rosterSummary`), the status chip (`playerStatusChip`), the list
  (`playerTable`), the grid (`playerGrid`) and the modal (`playerDetailsModal`). Nothing marks an
  injury.
- **Central lineup strength.** `lineupStrength` (`domains/hub/lineupStrength/lineupStrength.ts`)
  uses the players marked `isStarter` first and only falls back to `determineStarters`. Leaving the
  injured out means leaving them out of its input, not only of `determineStarters`.
- **News.** `NEWS_TYPES` is `result`, `performance`, `record`, `playoffs`
  (`shared/types/news.ts`); `league_news.type` is plain text, so a new type needs no migration.
  `buildWeekNews` runs pure rules over `WeekNewsInput` (games, player lines, records), sorts by
  importance and cuts at `MAX_NEWS_PER_WEEK = 12` (`newsThresholds.ts`). `newsTypeLabels.ts` holds a
  `Record<NewsType, string>` for the type labels and the filters, so a new type must be added there
  or the typecheck fails. The week's injuries are not an input today.
- **RED-114 is in flight.** RED-114 ("Notícias: trocas, contratações e renovações") adds the type
  `market` to `NEWS_TYPES` on its own branch (`lpansarini/red-114-noticias-trocas-contratacoes-e-renovacoes`,
  not on `main`), and its market items sit outside the game news' cap per week. Both features edit
  `NEWS_TYPES` and `newsTypeLabels.ts`; whichever merges second resolves a small conflict. This
  spec does not depend on `market`.
- **Careers.** A career has its own rows per player (`careerPlayers`, read through `rosterOf`), and
  a game with no career reads the base players. Injuries belong to careers (FR-004); a game with no
  career draws none.
- **Analytics.** `roster_status_changed` is typed `{ status, position }` in `eventProperties.ts`;
  `news_filtered` carries the type; `featureCatalog.ts` names the features counted by
  `feature_used`; the engagement dashboard is `lib/analytics/dashboards/engagementDashboard.ts`.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Players get hurt in games and miss weeks (Priority: P1)

During any game of the season, a player is sometimes hurt on a play. He leaves the game at once
and his backup takes his place for the rest of it. The injury has a name and a number of weeks
out. He misses his team's games for those weeks and is back once they pass. Every team suffers
injuries at about the NFL's rate, most short and a few season-ending.

**Why this priority**: It is the issue's point. Without it no roster ever loses a starter.

**Independent Test**: Play a seeded week. A player the game hurt with N weeks out plays no snap in
his team's next N weeks and plays again in the week after them.

**Acceptance Scenarios**:

1. **Given** a game in progress, **When** a play draws an injury, **Then** the hurt player plays no
   further snap in that game, and the best healthy player at a fitting position takes his slot.
2. **Given** a player hurt with N weeks out, **When** the next N weeks are played, **Then** he is
   not on the field in any of them, and the starters of his team are chosen without him.
3. **Given** the N weeks have closed, **When** his team plays next, **Then** he is available again
   and starts if he is still the best at his position.
4. **Given** a season-ending injury, **When** the remaining weeks and the playoffs are played,
   **Then** the player misses all of them, and he is healthy when the next season starts.
5. **Given** the same game played twice from the same seed, **When** both are finished, **Then**
   the same players are hurt on the same plays with the same weeks out.
6. **Given** many seeded games, **When** their injuries are counted, **Then** the rate per team per
   game, the weeks out and the positions hurt fall inside the NFL bands of the Success Criteria.

---

### User Story 2 - The coach sees who is hurt and for how long (Priority: P1)

The coach opens the Roster and sees, on every hurt player's row and card, that he is out and for
how many weeks. Opening the player shows the injury, the weeks left and the week he is expected
back. A player hurt in the coach's own live game shows in the play-by-play as it happens.

**Why this priority**: The issue's "done" asks the roster to show it. A hidden injury only looks
like a starter who stopped playing.

**Independent Test**: After a week in which a player of the coach's team was hurt, the Roster marks
him with the weeks out, and the modal names the injury and his return week.

**Acceptance Scenarios**:

1. **Given** a player of the coach's team with an open injury, **When** the coach opens the Roster,
   **Then** his row and card show he is out and the weeks left.
2. **Given** the same player, **When** the coach opens him, **Then** the modal shows the injury's
   name, the weeks left and the week he is expected back, or "out for the season".
3. **Given** a week closes, **When** the Roster is read again, **Then** each injury shows one week
   fewer, and a healed player shows no mark.
4. **Given** the coach's live game, **When** one of the 22 players on the field is hurt, **Then**
   the play-by-play shows who was hurt and that he will not return, and the next snap is played
   without him, with no pause and no choice for the coach.
5. **Given** an injury in one of the week's other games, **When** that game is not yet shown up to
   the live clock, **Then** the injury does not show anywhere before the game does.

---

### User Story 3 - The coach places an injured player on injured reserve (Priority: P2)

From the player modal the coach places a hurt player on injured reserve, which frees his place on
the active roster so another player can be signed or promoted. When the injury heals, the coach
activates him again.

**Why this priority**: The issue asks for it, and it makes a long injury a roster decision, but
the season plays without it.

**Independent Test**: Place a player out for six weeks on IR: the active count drops by one. Try
to activate him before he heals: refused with the weeks left. Activate him after: accepted.

**Acceptance Scenarios**:

1. **Given** a hurt active player, **When** the coach places him on IR, **Then** he leaves the
   active roster count and shows in the Injured Reserve tab with his weeks left.
2. **Given** a healthy player, **When** the coach tries to place him on IR, **Then** it is refused
   and the modal does not offer it.
3. **Given** a player on IR whose injury has not healed, or who has been there less than 4 weeks,
   **When** the coach activates him, **Then** it is refused with what is left.
4. **Given** a player on IR whose injury healed and who has been there 4 weeks, **When** the coach
   activates him and the active roster has room, **Then** he is active and can start.
5. **Given** a player already on IR with no injury, **When** the coach activates him, **Then** it
   works as it does today.

---

### User Story 4 - Starters' injuries become news (Priority: P2)

When a week closes, the injuries of the week that matter become league news: a starter out for a
long time or for the season, a starting quarterback, and every starter of the coach's own team.
The story names the player, his team, the injury and how long he is out, and opens his page.

**Why this priority**: The issue asks for it, and it tells the coach what changed around the
league, but nothing plays differently without it.

**Independent Test**: Close a week in which a starting QB was hurt: the week's news has a story
with his name, team, injury and weeks out, linking to his page.

**Acceptance Scenarios**:

1. **Given** a starter hurt in a week with four or more weeks out or for the season, or a starting
   QB hurt, **When** the week closes, **Then** an injury story is written for him.
2. **Given** a starter of the coach's team hurt for any number of weeks, **When** the week closes,
   **Then** an injury story is written for him.
3. **Given** a backup hurt for two weeks on another team, **When** the week closes, **Then** no
   story is written for him.
4. **Given** the week closes twice, **When** the news is read, **Then** each injury story is there
   once.
5. **Given** the news page, **When** the coach filters by type, **Then** injuries are one of the
   types.

---

### User Story 5 - The Central counts only healthy players (Priority: P3)

The Central's matchup compares the coach's lineup with the next opponent's. A hurt starter is left
out of it, so the strength shown is the lineup that will play.

**Why this priority**: A small correction to a number already shown. The feature works without it.

**Independent Test**: With the coach's QB hurt, the Central's lineup strength is computed with the
backup QB.

**Acceptance Scenarios**:

1. **Given** a starter of either team is hurt for next week, **When** the Central is read, **Then**
   the lineup strength is computed without him.

---

### Edge Cases

- A team with no healthy player at a position (both QBs hurt) still plays: the best healthy player
  at a fitting position takes the slot, and the Roster shows the gap through the injury marks.
- A kicker or punter hurt in a game: the other specialist kicks for the rest of it, as
  `determineStarters` in the league already does when one is missing; if neither is healthy the
  fitting-position rule above applies.
- A player hurt on the last play of the season, or in the playoffs, heals when the next season
  starts. No injury crosses into a new season.
- A player traded or released while hurt keeps his injury and its weeks left.
- A week in which the coach's team has a bye still counts as a week out, as in the NFL.
- An injury is never drawn on a kneel, a spike, a field goal, an extra point or a punt. Only plays
  where players collide in the game's model (runs, passes, returns) can draw one.
- The admin fast forward and the instant games draw injuries the same way the live and the week
  games do.
- A career started before this release begins with no injuries and is not changed by it.
- Two closes of the same week never take two weeks off an injury.
- A hurt player on the active roster still counts toward the 53 until he is moved.
- A hurt player who is the only one of his position on the roster: the slot goes to a fitting
  position, and nothing signs a replacement.
- A game with no career (base roster) draws no injuries, because there is no career to keep them.
- Admin scenario runs that change the seed variation get their own injuries with the new seed.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Every simulation path (the coach's live game, the week's other games, the instant
  games and the admin fast forward) MUST draw injuries on the plays where players collide, through
  one rule, from a generator derived from the game's seed with its own salt, so a game replays with
  the same injuries and the plays before its first injury do not change.
- **FR-002**: The chance of an injury on a play MUST make the league's rate of injuries costing at
  least one week land near the NFL's in-game rate (Success Criteria), and MUST depend on the
  player's position group by the NFL's relative rates. The weeks out are drawn about 45% one week,
  30% two to three, 15% four to eight and 10% for the season. The player's age and ratings, the
  `injury` rating included, MUST NOT change the chance.
- **FR-003**: A hurt player MUST play no further snap in that game, and the starters MUST be chosen
  again without him, in both simulation paths, and the new starters MUST be kept with the live
  game's situation so a later snap or a restart reads them.
- **FR-004**: The system MUST save every injury when its game is final, per career: player, team,
  game, week, injury name, weeks out and weeks left.
- **FR-005**: Each week close MUST take one week off every open injury of the career, once per
  week, and stop at zero.
- **FR-006**: The starters of every game, and the lineup strength on the Central, MUST be chosen
  among the players with no open injury. Loading the players of a game MUST leave out the hurt.
- **FR-007**: Every injury MUST heal when the next season starts.
- **FR-008**: The Roster MUST mark every hurt player of the coach's team with the weeks left, on
  the list and the grid, and the player modal MUST show the injury's name, the weeks left and the
  expected return week, or "out for the season", as the boards show.
- **FR-009**: The coach's live game MUST show an injury in its play-by-play when it happens, as
  "Jogo · lesão no lance a lance" shows it, and MUST NOT pause, ask or offer a choice.
- **FR-010**: An injury in one of the week's other games MUST NOT show on any screen before that
  game is shown up to the live clock.
- **FR-011**: The system MUST refuse to place a player with no open injury on IR. A player with an
  injury MAY be placed on IR from the modal. Players already on IR keep their status.
- **FR-012**: The system MUST refuse to activate a player placed on IR for an injury before the
  injury has healed and he has spent 4 weeks there, and MUST say what is left. The other teams
  MUST NOT place anyone on IR.
- **FR-013**: The week's news MUST include a story of a new type `injury` for each injury of the
  week to a starter out four weeks or more or for the season, to a starting QB, or to a starter of
  the coach's team, naming the player, his team, the injury and the weeks out, linked to the
  player's page. It competes for the week's 12 slots by importance, a starting QB or a
  season-ending injury ranking above the others, and it is written once per injury.
- **FR-014**: The system MUST send the analytics events the Measurement section names and put them
  on the engagement dashboard.
- **FR-015**: A career whose season started before this release MUST keep playing with no error
  and with no injury from before.

### Key Entities

- **Injury**: a player of a career hurt on a play: the career, the player, his team at the time,
  the game, the week, a name from a short list (ankle, hamstring, concussion, shoulder, knee,
  torn ACL), the weeks out when it happened and the weeks left. Open while weeks are left; a
  season-ending injury stays open until the next season starts.
- **Hurt player**: a player with an open injury. He keeps his roster status (active, inactive or
  IR) but cannot be on the field.
- **Injury story**: a league news item of type `injury`, written once per injury at the week
  close.

## Measurement _(mandatory)_

- `player_injured` (server, new): sent for each new injury of the coach's team, with `position`,
  `weeks` (the number, or `season`) and `starter` (whether he started that game). It needs an entry
  in `eventProperties.ts` and `eventCatalog.ts`.
- `roster_status_changed` (server, existing): gains `injured`, true when the moved player has an
  open injury, so the IR moves of hurt players can be told from the others.
- `feature_used` gains `roster.injured_player` in `featureCatalog.ts`: the coach opened a hurt
  player's modal.
- `news_filtered` already carries the news type, so the new `injury` type shows in it with no
  change; `NewsType` grows by one value.
- Dashboard: `engagementDashboard.ts` gets a chart of the coach's team injuries per week by weeks
  out, and one of the IR moves split by `injured`. `catalogCoverage.test.ts` must stay green.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Over 200 seeded games, injuries costing at least one week fall between 0.8 and 1.5
  per team per game. Basis: about 800 regular-season game-loss injuries a season without head
  injuries and illness (Binney et al., the 2016 season), of which about 59% happen in games (the
  NFL lower extremity study, 2015 to 2018), over the source's 512 team games: about 1 per team per
  game with concussions added.
- **SC-002**: Over the same games, the mean weeks out falls between 2.5 and 4.5, and season-ending
  injuries are 5% to 15% of all. Basis: lower-extremity time-loss injuries cost about 28 days each
  on average (the same study); concussed players miss a median of 9 days (NFL concussions, 2015 to
  2020).
- **SC-003**: Over the same games, injuries by position group follow the NFL ranking per team game
  (Lawrence et al.): WR, TE, DB, RB and LB above OL and QB, and K and P the lowest.
- **SC-004**: In 100% of seeded checks, a player out N weeks plays no snap in his team's next N
  weeks and is available in the week after.
- **SC-005**: The same seed always gives the same injuries in every simulation path.
- **SC-006**: The seeded realism suites (scoring, yards, field position) stay inside their ranges.
  Their snapshots change on purpose from the first injury of each game, because backups now play.
- **SC-007**: A coach can tell who is out on his team, and for how long, from the Roster without
  opening any player.

## Assumptions

- The rates are the NFL's in-game rates. Practice injuries and injuries that cost no week (a
  player who misses a few snaps and returns) are not modeled.
- The NFL references are Lawrence, Hutchison and Comper, "Descriptive Epidemiology of
  Musculoskeletal Injuries and Concussions in the NFL, 2012–2014", OJSM 2015
  (https://pmc.ncbi.nlm.nih.gov/articles/PMC4622347); Binney et al., "NFL Injuries Before and After
  the 2011 CBA" (https://arxiv.org/abs/1805.01271); and "Incidence of Lower Extremity Injury in the
  NFL: 2015 to 2018", AJSM 2020 (https://pubmed.ncbi.nlm.nih.gov/32485114/). No public source gives
  the full distribution of weeks missed; the split in FR-002 is fitted to the means they report.
- The players exposed on a play are the 22 on the field. A player who takes no snap cannot be hurt.
- The other teams handle injuries only through the starters rule (FR-006). They never sign a
  replacement or move a player to IR because of one.
- An injury does not lower a player's ratings or development. It only keeps him off the field.
- The league news cap per week (12) stays. If RED-114 merges first, its `market` items stay outside
  this cap as RED-114 decides.
- An injury report page, injury-prone ratings, return-in-game and coach substitution choices are
  out of scope.
- Not grounded in the code yet: the play-by-play component and how it reads an event (the plan
  finds it), the exact way the fast forward reaches the week's games, and the number of
  collision plays per game that turns the NFL rate into a per-play chance (the plan calibrates it
  against SC-001).
