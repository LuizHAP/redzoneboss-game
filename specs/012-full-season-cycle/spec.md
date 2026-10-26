# Feature Specification: A Full Season, From the Playoffs to the Super Bowl, the Offseason and a New Year

**Linear**: RED-12 (https://linear.app/redzonegame/issue/RED-12/temporada-completa-playoffs-ate-o-super-bowl-offseason-e-ano-novo)

**Feature Branch**: `lpansarini/red-12-temporada-completa-playoffs-ate-o-super-bowl-offseason-e-ano`

**Created**: 2026-10-25

**Status**: Draft

**Input**: User description: "Linear RED-12, filed 2026-10-06. The owner picked it on 2026-10-25
over RED-36, RED-10 and RED-39, then answered three scope questions the same day: one issue for
everything ('Tudo numa issue só'), players evolve per career ('Sim, por carreira'), and each new
season gets a newly generated schedule that follows the NFL's rules ('Gerar um novo', the option
that also covers RED-37's bye week)."

## Original Issue

**RED-12: Temporada completa: playoffs até o Super Bowl, offseason e ano novo**

Team RedzoneGame · project Modo Carreira · milestone Fase 2 · Temporada e carreira · label Feature ·
no priority · created 2026-10-06 · blocks RED-17 · no comments.

> ## Contexto
>
> Hoje os playoffs param no Wild Card: `POST /schedule/playoffs/generate` cria só essa rodada, como
> semana 18, e nada gera as seguintes. Nenhum campeão é registrado e a temporada nunca vira o ano. Os
> serviços de envelhecimento e evolução dos jogadores já existem (`services/playerDevelopment`, rotas
> `/player-development/process` e `/aging`), mas nenhum fluxo do jogo os chama. Esta issue absorve a
> fase 6 do GSD (progressão de OVR).
>
> ## Escopo
>
> - Rodadas Divisional, Conference Championship e Super Bowl, com o chaveamento da NFL.
> - Campeão da temporada registrado, junto com os campeões de conferência e de divisão.
> - Offseason:
>   - jogadores envelhecem e evoluem (ou caem) com os serviços que já existem;
>   - aposentadorias;
>   - contratos perdem um ano.
> - Nova temporada com o calendário gerado e as estatísticas zeradas, mantendo o histórico da
>   anterior.
> - O avançar leva o jogador por essas etapas: fim da temporada regular, playoffs, offseason,
>   temporada nova.
>
> ## Pronto quando
>
> - Dá para jogar duas temporadas seguidas.
> - O campeão da primeira fica registrado.
> - Os jogadores estão um ano mais velhos, com o OVR atualizado.
> - Cada regra nova (chaveamento, envelhecimento, aposentadoria) tem teste, com estatísticas em
>   faixas e não valores exatos.

## Clarifications

### Session 2026-10-25

- Q: One issue or split (playoffs first, offseason later)? → A: One issue for everything.
- Q: Do players evolve separately in each career? → A: Yes. Age, rating, experience, contract and
  retirement belong to the career; one player's season never changes another career or the base
  league.
- Q: How is the next season's schedule made? → A: Generated for each new season, dated in its year,
  following the NFL's formula (17 games, 6 against the division, one bye week per team). The first
  season of a career keeps the base schedule it copies today.

## How the game stands today (2026-10-25)

Mapped from the code before writing this spec, since the issue predates the game's move into Next:

- No one reaches the playoffs. After the last regular-season week the Central reads "Regular season
  complete. The playoff bracket hasn't been generated yet." and offers no way forward; the Wild Card
  round is created only by a development tool no screen renders.
- Only the Wild Card round exists (7 seeds per conference, seed 1 idle). Nothing plays the later
  rounds or records a champion; a season's status never becomes `completed`.
- A playoff game would add to the regular-season record and player totals, and could end tied
  (postseason overtime is off).
- Age, rating and experience live on the league-wide `players` table; the existing aging and
  development writers change every career at once. Retirement does not exist. Contract years are
  never decremented.
- The base schedule (2026) is 16 games in weeks 1–16, random pairings, no bye; week 17 is empty.
- Stats are kept per season, and the newest season of a career already counts as its current one.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The regular season ends and the playoffs begin (Priority: P1)

When the player closes the last week of the regular season, the 14-team bracket is seeded by NFL
rules and the Wild Card round is scheduled. A player whose team made it plays its game like any
other week; one whose team did not sees where it finished and moves the season forward with the
others' games simulated.

**Why this priority**: today every beta player who reaches the end of the season is stuck.

**Independent Test**: on a career at its last regular-season week, advance; see the bracket with 7
seeds per conference and 6 Wild Card games, and either play or simulate the round.

**Acceptance Scenarios**:

1. **Given** the last regular-season week is over, **When** the player advances, **Then** the season
   moves to the playoffs, seeds 1–7 per conference are fixed (4 division winners by record, then 3
   wild cards), and 2v7, 3v6, 4v5 are scheduled in each conference with the higher seed at home.
2. **Given** a week with no game for the player's team (a bye, an empty week, or eliminated),
   **When** the player opens the Central, **Then** it offers to advance, which simulates the week's
   games and moves on.
3. **Given** seeding ties, **When** seeds are fixed, **Then** the NFL tiebreakers the league already
   uses for standings decide them, never the order of the rows.

### User Story 2 - The playoffs go round by round to a champion (Priority: P1)

Each closed round schedules the next with NFL reseeding (the top remaining seed hosts the lowest),
through the Divisional round and the Conference Championships to the Super Bowl. The Super Bowl's
winner is the season's champion; the conference champions and division winners are recorded too.

**Independent Test**: simulate through the four rounds; the season ends with one champion, two
conference champions and eight division winners recorded, and its status is complete.

**Acceptance Scenarios**:

1. **Given** the Wild Card round is over, **When** the player advances, **Then** the Divisional round
   pairs seed 1 with the lowest remaining seed and the other two survivors, per conference.
2. **Given** a playoff game tied after regulation, **When** it is played, **Then** postseason overtime
   decides it; a playoff game never ends tied.
3. **Given** playoff games, **When** the standings, the season record and the stat leaders are read,
   **Then** they count the regular season only; playoff results show in the bracket.
4. **Given** the Super Bowl is over, **When** the player opens the Central, **Then** it shows the
   champion (and the player's own result), and the schedule's playoffs tab shows the full bracket.

### User Story 3 - The offseason ages and changes the roster (Priority: P1)

From the completed season the player moves on to the offseason. Every player in the career gets a
year older; young players tend to improve and old ones to decline, shaped by age, potential and how
much they played; some veterans retire and a rookie at the same position takes their roster spot;
contracts lose a year, and an expiring one is renewed until the market (RED-17) exists. The player
sees a summary for their team.

**Independent Test**: complete a season and move on; every player in the career is a year older,
ratings changed within the expected bands, retirees left the roster with a rookie in their place,
and the base league and other careers are untouched.

**Acceptance Scenarios**:

1. **Given** a completed season, **When** the offseason runs, **Then** each career player's age and
   experience go up by one and their rating changes within the bands of the development rules.
2. **Given** a large league sample, **When** ratings change, **Then** players 25 and under improve on
   average, players 30 and over decline on average, and no rating leaves 1–99.
3. **Given** veterans, **When** retirements are decided, **Then** retirement grows with age and with a
   low rating; nobody under 30 retires, and every roster stays complete by position.
4. **Given** two careers and the base league, **When** one career's offseason runs, **Then** the other
   career and the base league keep their ages and ratings.
5. **Given** contracts, **When** the offseason runs, **Then** each loses a year; one reaching zero is
   renewed for a new term at the same salary.
6. **Given** the offseason ran, **When** the player opens the Central, **Then** a summary lists their
   team's retirements and its biggest risers and fallers.

### User Story 4 - A new season starts with a new schedule (Priority: P1)

The offseason opens the next season: one year later, a new schedule generated by the NFL's formula,
records and stats at zero, and the previous season kept with its champion. The player plays it like
the first.

**Independent Test**: play two seasons in a row; the second has its own year, a valid NFL-style
schedule, zeroed records, and the first season's champion is still recorded.

**Acceptance Scenarios**:

1. **Given** the offseason ran, **When** the new season starts, **Then** its year is the previous one
   plus one, its status is the regular season at week 1, and every team's record is 0-0.
2. **Given** the generated schedule, **When** it is checked, **Then** every team plays 17 games over
   18 weeks with exactly one bye, plays each division rival twice (home and away), has 8 or 9 home
   games, and never plays twice in a week.
3. **Given** consecutive seasons, **When** their schedules are generated, **Then** the divisions each
   division plays rotate as the NFL's do.
4. **Given** the new season, **When** history is read, **Then** the previous season's champion,
   standings and stats are still there.

### Edge Cases

- A player who stops mid-playoffs and comes back finds the same round; advancing is idempotent (a
  repeated request never schedules a round twice).
- The base 2026 schedule (16 games, empty week 17) still reaches the playoffs: the empty week is an
  advance with no team game.
- A player who changes franchise mid-season keeps the existing rule (a new career); the old career's
  seasons stay as history.
- A retirement at a thin position (the only kicker) is always replaced, so every simulated game has
  the positions it needs.
- Development tools (reset season) keep working on the current season.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Closing the last regular-season week of a career season MUST seed the playoffs (7 per
  conference: 4 division winners, then 3 wild cards, NFL tiebreakers) and schedule the Wild Card
  round (2v7, 3v6, 4v5, higher seed at home), moving the season to the playoffs.
- **FR-002**: Closing a playoff round MUST schedule the next with NFL reseeding: Divisional, then
  Conference Championships, then the Super Bowl; closing the Super Bowl MUST complete the season.
- **FR-003**: Playoff games MUST be marked with their round, use postseason overtime (no ties), and be
  left out of the regular-season records, standings and season stat totals.
- **FR-004**: A season MUST record its champion, both conference champions and the eight division
  winners.
- **FR-005**: The Central MUST let the player advance any week their team has no game (bye, empty
  week, eliminated), simulating that week's games.
- **FR-006**: Age, experience, rating, contract and retirement MUST be kept per career, starting from
  the league's values when the career starts; every screen and the simulation MUST read the career's
  values for a career season.
- **FR-007**: Moving on from a completed season MUST run the offseason for that career: aging,
  development, retirements with a rookie replacement at the same position, and contracts losing a
  year (renewed at zero).
- **FR-008**: The offseason MUST open the next season (year + 1, regular season at week 1, zeroed
  records) with a schedule generated by the NFL formula, and keep the previous season and its
  honors as history.
- **FR-009**: Every new rule (seeding, reseeding, development, aging, retirement, schedule) MUST have
  tests; statistical rules MUST be asserted as bands over large samples.
- **FR-010**: The Central MUST show the state of each stage: the bracket and the player's seed in the
  playoffs, the champion when the season is complete, and the offseason summary at the start of the
  new season.

### Key Entities

- **Playoff round**: Wild Card, Divisional, Conference Championship, Super Bowl; a game's round.
- **Season honors**: the champion, the conference champions and the division winners of a season.
- **Career player**: a player as one career knows them: team, status, salary, contract, age,
  experience, rating, retirement.
- **Season**: a career's year, its status (regular, playoffs, completed) and its schedule.

## Measurement _(mandatory)_

- **Events** (server): `playoffs_started` (the player's seed or `null` when out), `season_completed`
  (year, champion team, the player's finish: champion, lost in round, missed), `season_started`
  (year, season number in the career); `game_finished` gains `playoff_round`.
- **Features**: none new; the playoffs tab is already a page.
- **Dashboards**: Engagement gains "Temporadas terminadas e começadas"; Retention gains "Chegam ao fim
  da temporada" (funnel `game_finished` → `playoffs_started` → `season_completed` →
  `season_started`).

## Success Criteria _(mandatory)_

- **SC-001**: A player can play two full seasons in a row, playoffs included, without a development
  tool.
- **SC-002**: Every completed season has exactly one champion, two conference champions and eight
  division winners recorded.
- **SC-003**: After an offseason every player in the career is one year older, and the league-wide
  rating changes sit in the bands of FR-009 over a large sample.
- **SC-004**: Every generated schedule passes the NFL structure checks (17 games, 18 weeks, one bye,
  6 division games, 8–9 home games).
- **SC-005**: No playoff game counts in the regular-season standings or leaders.

## Assumptions

- The Super Bowl is played at the higher seed's stadium (the data has no neutral site).
- Retirement and development bands follow NFL norms (a player's prime around 26–30; most players
  retire between 30 and 36); exact rates live in the plan and are asserted as bands.
- Expiring contracts renew automatically until the market (RED-17) adds free agency; rookies that
  replace retirees are generated, until the draft (RED-17).
- The first season of a career keeps today's base schedule; generated schedules start with the
  career's second season. The base league itself is not advanced.
- Playoff player stats stay in the game's box score and play-by-play; season totals count the
  regular season.
- RED-37 (a bye week per team) is covered for generated seasons.
