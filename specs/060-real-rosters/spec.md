# Feature Specification: Real 2026 Rosters with Names, Teams and OVR

**Linear**: RED-60 (https://linear.app/redzonegame/issue/RED-60/elencos-reais-da-temporada-2026-jogadores-com-nomes-times-e-ovr-reais)

**Feature Branch**: `lpansarini/red-60-elencos-reais-da-temporada-2026-jogadores-com-nomes-times-e`

**Created**: 2026-10-12

**Status**: Draft

**Input**: User description: "Linear RED-60, started with /start-issue on 2026-10-12, chosen by the
user as the next issue right after RED-56 merged. The user's words in the session: 'pode configurar
os logos oficiais no projeto tb, dos times, com os jogadores com nomes corretos. Se possível, puxe os
dados reais de 2026' and 'ovr também'. The logos went to RED-59."

## Original Issue

**RED-60: Elencos reais da temporada 2026: jogadores com nomes, times e OVR reais**

Team RedzoneGame · no project · no milestone · label Feature · priority Medium · created
2026-10-12 · no comments.

> ## Contexto
>
> Em 2026-10-12, durante a RED-57, o usuário pediu que o jogo use os elencos reais da NFL de 2026:
> cada jogador com o nome certo, no time certo, e com OVR real. A liga real continua no jogo
> (decisão de 2026-10-11), e os logos ficam na RED-59.
>
> Hoje os 1.792 jogadores (56 por time) são gerados por
> `packages/backend/src/db/seeds/data/players.ts`. O gerador sorteia nome e sobrenome de listas
> curtas, então às vezes forma um nome real inteiro no time errado ("Patrick Mahomes" como LG dos
> Giants), e os atributos (1 a 100, por posição) também são sorteados. Os jogadores entram por
> migration (`20261007122718_reference_data.sql`), e o OVR sai dos atributos
> (`docs/OVR_SYSTEM_IMPLEMENTATION.md`).
>
> ## Escopo
>
> - Os elencos reais de 2026 dos 32 times: nome, posição, número da camisa, time, idade e college.
> - Atributos por posição que deem a cada jogador um OVR coerente com o nível real dele.
> - Uma migration nova com os jogadores, sem editar as já aplicadas, mantendo a temporada 2026 e os
>   jogos.
> - A liga de demonstração da RED-57 continua funcionando: ela troca os nomes por id e confere contra
>   a lista de atletas.
>
> ## Perguntas em aberto (resposta proposta entre parênteses)
>
> 1. De onde vêm os elencos? (Do nflverse: `roster_2026.csv` do release `rosters` de
>    `nflverse/nflverse-data`, que é público e atualizado toda semana. O download precisa de ok
>    antes, com o nome do arquivo, a fonte e o tamanho.)
> 2. De onde vem o OVR real? (Os ratings do Madden são dados da EA. A proposta é derivar os
>    atributos de dados públicos do nflverse, como as estatísticas da temporada 2025, snaps e
>    combine, calibrados para as faixas de OVR do jogo. Os jogadores com pouco histórico, como os
>    rookies, ficam com valores pela posição e pela rodada do draft.)
> 3. Qual data de elenco vale? (A semana mais recente na hora do import; um script refaz o import
>    mais tarde.)
> 4. Os ids dos jogadores mudam? (Ids novos derivados do id do nflverse. Na base local não há
>    histórico a preservar, e no projeto real o jogo ainda não está aberto.)
> 5. Quantos jogadores por time? (O elenco ativo de 53 mais o practice squad, até o limite que o
>    jogo usa hoje. Precisa confirmar no plano.)
>
> ## Risco, aceito em 2026-10-11
>
> Nome de atleta em uso comercial pede licença (NFLPA nos EUA; art. 18 do Código Civil no Brasil).
> O usuário decidiu manter a liga real. Revisar antes de cobrar pelo jogo ou abri-lo ao público,
> junto com a RED-59.
>
> ## Pronto quando
>
> - Os 32 times têm os jogadores reais de 2026, com os nomes certos, nos times certos.
> - O OVR de cada jogador acompanha o nível real dele: os titulares conhecidos aparecem entre os
>   melhores da posição.
> - A temporada 2026, os jogos e a liga de demonstração continuam funcionando.

## Clarifications

### Session 2026-10-12 (defaults proposed when the spec was written)

Facts found in the code while starting:

- **Ratings in use**: the game and the simulation read each player's position, OVR, depth and
  starter flag. The per-position attributes are generated only to compute the OVR and are not
  kept. A real OVR therefore means a credible OVR per player; storing attributes is not needed.
- **Starters**: each team needs a QB, two RB/FB, three WR, a TE, LT, LG, C, RG and RT, two DE, two
  DT/NT, two OLB, an MLB/ILB, two CB, an FS, an SS, a K, a P and an LS. That is a 4-3 base, while
  real rosters list 3-4 edge rushers as OLB, guards and tackles without a side, and safeties as S.
- **Contracts**: players also carry salary and contract years, and the generated salaries are
  inflated (RED-13: a $646.6M payroll against a $255.4M cap).
- **History**: the real project has the game closed, so no player history exists there; local
  databases are rebuilt from the migrations.

Each open point got a default; the owner confirms or changes them in "Perguntas para o dono".

- Q: Where do the rosters come from? → A: from the public nflverse data: the 2026 rosters, plus
  the depth charts for sides and safety roles, plus the public files the OVR needs. Each file is
  downloaded only after the owner's ok, with its name, source and size.
- Q: Where does the OVR come from? → A: derived only from public data, never from Madden or any
  other proprietary rating. The signals are the contract value within the position, the recent
  snap share and production, and the draft slot for players with little history. They are mapped
  onto the game's current OVR bands so the simulation keeps its balance.
- Q: Which roster date counts? → A: the latest week available at import time, recorded with the
  import. A command redoes the import later into a new migration.
- Q: Do player ids change? → A: yes, once. New ids derive from the public data's player id, so a
  later refresh updates the same player instead of creating a duplicate.
- Q: Who is on each team? → A: the active roster plays. Injured reserve and practice squad come
  along with their statuses and never start a game.
- Q: Salaries? → A: the real contract value and years, when the public data has them, which also
  brings each payroll near a real one. Without them, the generated values stay and RED-13 is
  unchanged.
- Q: What happens to the generated players? → A: the new migration removes them and their stats.
  The 2026 season and its games stay.
- Q: Does the demo league still work? → A: yes. It still renames every player by id, and its
  names still never match a real athlete, including everyone just imported.

### Session 2026-10-12 (owner's answers)

The owner confirmed the proposed answers to questions 2 to 5 ("Perguntas para o dono"): OVR from
public data (contract value within the position, snaps and production of 2025 and 2026, draft for
rookies); the active roster plus injured reserve and practice squad, with their statuses; real
contracts; the latest week, with a command to refresh. Question 1 (the nflverse source) stands as
proposed: every file is listed with name, source and size for the owner's ok before downloading.

### Session 2026-10-12 (mid-build checkpoint)

After the first migration and its report, the owner decided:

- Q: The OVR puts young QBs off to a strong 2026 start (Maye, Caleb Williams, Bryce Young, 89) above
  Mahomes (85), and Puka Nacua at 83. Change the weights? → A: **no, keep them**; Nacua leaves the
  star list.
- Q: Real 2026 payrolls run from 49% to 120% of the game's 2024 cap ($255.4M). → A: **the cap moves
  to 2026**: $301.1M, the value the 2026 contracts imply, with the floor at the same share. The
  owner confirmed it again: "os dados que vc pegou são mais reais".
- Q: 26 teams carry 54 or 55 active players and 4 carry 17 on the practice squad, above the game's
  53 and 16. → A: **the game's limits rise** to 55 active (two game-day elevations) and 17 on the
  practice squad (the international pathway player); the rosters stay as the source has them.
- Q: Apply the migration to the local database? → A: yes.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - A coach finds the real players on their team (Priority: P1)

A player picks a franchise and opens the roster. Every name is a real player on that team in
2026, at a position, number, age and college that match reality. No real name shows up on the
wrong team.

**Why this priority**: it is what the owner asked for, and every other story depends on the real
players being in the database.

**Independent Test**: open the roster of any franchise and compare it with the source's roster for
that team on the import date.

**Acceptance Scenarios**:

1. **Given** the import is applied, **When** a coach opens any team's roster, **Then** every active
   player listed is on that team in the source data, with the same name, position group, jersey
   number, age and college.
2. **Given** the import is applied, **When** anyone searches the league for a real player's name,
   **Then** that player appears once, on the team the source gives.
3. **Given** a player on injured reserve or the practice squad in the source, **When** the coach
   opens the roster, **Then** the player is listed with that status and is not in the starting
   lineup.

---

### User Story 2 - Ratings reflect each player's real level (Priority: P1)

The coach sees an OVR for each player that makes sense to a fan: the well-known starters sit near
the top of their position, backups and practice squad players sit lower, and every game still has
a full lineup on both sides.

**Why this priority**: real names with random ratings would look wrong at once, and the simulation
uses only the OVR to decide plays.

**Independent Test**: rank the league by OVR within each position and check it against the
starters in the source's depth charts and a fixed list of widely recognized stars; then simulate
games and check the results stay within the game's reference bands.

**Acceptance Scenarios**:

1. **Given** the import is applied, **When** the league's QBs are ranked by OVR, **Then** the
   starting QBs in the source's depth charts fill most of the top 32.
2. **Given** a rookie with no NFL snaps, **When** the coach opens his card, **Then** his OVR
   follows his position and draft slot: early picks above late picks and undrafted players.
3. **Given** any two teams, **When** the game simulates their matchup, **Then** both sides field a
   starter in every slot the game uses.
4. **Given** a full simulated season with the new rosters, **When** its statistics are checked,
   **Then** they stay within the same reference bands the simulation is held to today.

---

### User Story 3 - Payrolls look like real ones (Priority: P2)

The coach sees salaries and contract years that match each player's real deal, and the team's
payroll sits near a real NFL payroll instead of far above the cap.

**Why this priority**: valuable and cheap once real players are in, but the game plays without it.

**Independent Test**: compare a sample of players' salaries with the source's contract values, and
each team's payroll with the cap.

**Acceptance Scenarios**:

1. **Given** a player with a contract in the source, **When** the coach opens his card, **Then**
   salary and years left match the source.
2. **Given** a player with no contract in the source, **When** the coach opens his card, **Then**
   he carries the league minimum for his experience and one year.

---

### User Story 4 - The owner refreshes the rosters later (Priority: P2)

Weeks later, real teams have made moves. The owner runs one command after approving the downloads
and gets a new migration with the updated rosters. A player who changed teams moves, keeping the
same identity.

**Why this priority**: rosters change every week; a one-off import goes stale before launch.

**Independent Test**: run the refresh against two different source dates and check that a player
who changed teams in between keeps the same id and moves to the new team.

**Acceptance Scenarios**:

1. **Given** newer source data, **When** the owner runs the refresh, **Then** a new migration is
   written and no applied migration changes.
2. **Given** a player who moved from team A to team B between two imports, **When** the second
   import is applied, **Then** the same player is on team B, with no duplicate.

---

### User Story 5 - The demo league still makes the site's print (Priority: P3)

The owner loads the demo league locally to capture the HQ print. Every player is renamed, and no
demo name matches a real athlete, including the ones this import brought in.

**Why this priority**: the site's preview depends on it, but it runs only on the owner's machine.

**Independent Test**: apply the import, load the demo league, and check every player name against
the real athlete names.

**Acceptance Scenarios**:

1. **Given** the real rosters are in the local database, **When** the owner loads the demo league,
   **Then** every player gets a demo name and the load reports no match with a real athlete.

---

### Edge Cases

- **A real position the game does not have** (EDGE, LB, OL, S, G, T): it maps to a game position so
  that every starting slot is filled; the source's depth chart decides sides (LT or RT, FS or SS)
  when it has them.
- **A team short at a slot** (for example only one healthy C on the active roster): the closest
  real position fills it (a guard at C), never an empty slot.
- **Two players with the same name**: both stay, told apart by their source ids.
- **Jersey numbers**: two players on one team can share a number in reality (one on the practice
  squad); both are kept.
- **Missing fields** (college, height or birth date absent in the source): a neutral value fills
  the gap, and the player is still imported.
- **A player released between the import date and the migration**: the import reflects the source
  date; the next refresh catches it.
- **A team relocated or renamed in the source**: the team mapping fails loudly instead of dropping
  players.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Each of the 32 teams MUST hold the real players of its 2026 roster on the source
  date, with first and last name, position, jersey number, age, height, weight, college and years
  in the league.
- **FR-002**: Every real position MUST map to one of the game's positions so that each team has an
  active player for every starting slot (QB; two RB/FB; three WR; TE; LT, LG, C, RG, RT; two DE; two
  DT/NT; two OLB; MLB/ILB; two CB; FS; SS; K; P; LS) and at least one active backup at QB, at each
  offensive line spot group, and at CB.
- **FR-003**: Each player's status MUST follow the source: active players can start; injured
  reserve and practice squad players are kept with their status and never start.
- **FR-004**: Each player MUST get an OVR within the game's range, derived only from public data;
  no proprietary rating may be used, copied or approximated from a proprietary list.
- **FR-005**: Within each position, players with stronger real-level signals MUST rate higher:
  depth-chart starters above their backups, and a fixed list of widely recognized stars (built in
  the plan) at the top of their positions.
- **FR-006**: The OVR distribution of each position MUST stay within the bands the game uses today,
  so the simulation's balance and reference bands hold.
- **FR-007**: Players with little or no NFL history MUST get an OVR from their position and draft
  slot, with undrafted players below drafted ones.
- **FR-008**: The starting lineup and depth order MUST follow the source's depth chart where it
  exists, and the OVR elsewhere.
- **FR-009**: Salary and contract years MUST come from the source's real contracts when present;
  players without a contract get the league minimum for their experience and one year.
- **FR-016**: The league rules MUST carry the 2026 cap the real contracts imply and roster limits
  that hold the real rosters (55 active, 17 on the practice squad).
- **FR-010**: The rosters MUST reach every database as a new migration. No applied migration may be
  edited, and the 2026 season and its games MUST keep working.
- **FR-011**: The migration MUST remove the generated players and their stats.
- **FR-012**: Player ids MUST derive from the source's player id, so a later import updates the
  same player instead of adding a duplicate.
- **FR-013**: One command MUST rebuild the rosters from newer source data into another new
  migration, recording the source date it used.
- **FR-014**: No file may be downloaded without the owner's ok, given with its name, source and
  size.
- **FR-015**: The demo league MUST keep working with the real rosters, and none of its names may
  match a real athlete, including every player in the import.

### Key Entities

- **Player**: a real athlete on a team on the source date, with name, position in the game, jersey
  number, age, size, college, years in the league, status, OVR, salary, contract years, depth and
  starter flag, and an id derived from the source's player id.
- **Roster import**: one run of the import, with the source date and the files it used, producing
  one migration.
- **Position mapping**: the rule that turns a real position and depth-chart role into one of the
  game's positions.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: All 32 teams have their real players: 100% of the source's active players are on the
  right team with the right name, and no player appears twice.
- **SC-002**: Every team fills all 24 starting slots with active players.
- **SC-003**: At least 90% of the source's depth-chart starters rate in the top half of their
  position league-wide, and at least 75% of the starting QBs rate in the top 32 QBs.
- **SC-004**: Every player on the fixed star list rates 85 or higher.
- **SC-005**: A full simulated season with the real rosters keeps every statistic within the
  reference bands the simulation tests use today.
- **SC-006**: With real contracts and the 2026 cap, no team's payroll exceeds 110% of the game's
  salary cap, and the league's median payroll sits between 80% and 100% of it (a team with large
  dead money, such as Miami in 2026, can sit far below).

- **SC-007**: Loading the demo league on the real rosters renames every player and finds zero
  matches with real athletes.
- **SC-008**: Refreshing the rosters takes one command after the downloads are approved, and
  writes one new migration.

## Assumptions

- The public nflverse data covers the 2026 rosters, depth charts and contracts, and the 2025
  statistics and snap counts; the plan confirms each file and its columns before any download.
- The game keeps the real league (owner's decision of 2026-10-11, risk accepted). The athlete-name
  risk is reviewed before charging for the game or opening it to the public, together with RED-59.
- The simulation engine does not change; only the players it reads do.
- The real project has no player history to keep, because the game is closed there.
- Out of scope: team logos (RED-59), in-game roster moves during the season, a live sync with real
  transactions, and changes to the simulation's rules.

## Perguntas para o dono

Cada pergunta traz a resposta proposta entre parênteses. Respondidas em 12/10/2026: as
respostas propostas valem; os downloads da pergunta 1 ainda passam pelo seu ok, arquivo por
arquivo.

1. **Fonte e downloads:** usar os dados públicos do nflverse? Antes de baixar, eu listo cada
   arquivo com nome, fonte e tamanho para o seu ok. (Sim.)
2. **De onde vem o OVR:** derivar de dados públicos, combinando o valor do contrato dentro da
   posição, os snaps e a produção recentes, e o draft para quem tem pouco histórico? Nada do Madden.
   (Sim.)
3. **Quem entra em cada time:** o elenco ativo joga, e o injured reserve e o practice squad entram
   com o status deles, sem jogar? (Sim.)
4. **Salários:** usar os contratos reais, o que também deixa a folha de cada time perto da real?
   (Sim, quando o dado existir.)
5. **Data do elenco:** a semana mais recente na hora do import, com um comando para atualizar depois?
   (Sim.)
