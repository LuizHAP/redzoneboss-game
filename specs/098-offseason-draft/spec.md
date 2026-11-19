# Feature Specification: Offseason draft

**Linear**: RED-98 (https://linear.app/redzonegame/issue/RED-98/draft-na-offseason-classe-de-calouros-ordem-scouting-e-escolhas)

**Feature Branch**: `lpansarini/red-98-draft-na-offseason-classe-de-calouros`

**Created**: 2026-11-13

**Status**: Draft

**Input**: User description: "RED-98: Draft na offseason, cut to the draft without scouting, held before week 1 and resumable."

## Original Issue

**RED-98: Draft na offseason: classe de calouros, ordem, scouting e escolhas**

Team RedzoneGame · project Modo Carreira · milestone Fase 4 · Mercado · label Feature · parent RED-17 ·
created 2026-10-26 · no comments.

> ## Contexto
>
> Spec de futuro, separada da RED-17 para pensar o draft com calma. Hoje (RED-12) o offseason roda inteiro no "Start the next season": ratings mudam, todos envelhecem, quem se aposenta é trocado na hora por um rookie gerado na mesma posição e no mesmo slot, e contratos perdem um ano. O draft vai tomar o lugar dessa troca automática, e o offseason deixa de ser um clique e vira etapas.
>
> ## Como deve funcionar (proposta, a validar antes do plano)
>
> **Onde fica no ano**
>
> - Depois do Super Bowl, o offseason vira uma sequência de etapas na Central: aposentadorias e envelhecimento → renovações → free agency → **draft** → nova temporada. As etapas sem a participação do jogador podem ser simuladas.
> - A troca automática de aposentados por rookies sai: as vagas ficam abertas e são preenchidas pelo draft, pela free agency e, nos times da IA, por preenchimento automático no fim do offseason.
>
> **Ordem**
>
> - Regra da NFL: os 18 times fora dos playoffs pela campanha (pior primeiro), depois os eliminados por rodada, com o campeão em 32º. Desempate pela força da tabela e, se persistir, sorteio com a seed da carreira.
> - 7 rodadas de 32 escolhas, sem escolhas compensatórias no começo. Troca de escolhas fica para a parte de trocas da RED-17.
>
> **Classe de calouros**
>
> - Gerada por carreira e por ano (como os rookies de hoje, linhas com `career_id`), com uns 250 a 300 prospectos, distribuição de posições parecida com a da NFL e nomes da lista de nomes checados.
> - Cada prospecto tem rating real escondido e potencial; o jogador vê só uma faixa ou nota.
>
> **Scouting**
>
> - Pontos de scouting por temporada para estreitar a faixa dos prospectos que o jogador quer conhecer; combine e pró days revelam atributos físicos para todos.
>
> **As escolhas**
>
> - Na vez do jogador: escolher do board, ou auto-pick (melhor disponível pela necessidade do elenco).
> - Na vez da IA: melhor disponível com peso para a necessidade de posição.
> - Mesmo padrão da RED-94/RED-95: o jogador escolhe entre **simular até a minha escolha** (ou até o fim) e **acompanhar escolha a escolha**, com um painel do draft ao vivo.
> - Rookies draftados assinam pela escala de salário do slot; os não draftados vão para a free agency.
>
> **Limites**
>
> - Elenco de 53 (mais o practice squad da RED-17): o draft pode passar disso, e os cortes acontecem antes da temporada.
>
> ## Perguntas abertas
>
> - O jogador pode entrar no meio do draft e sair (retomar depois), ou o draft roda de uma vez?
> - Quanto o scouting custa e de onde vêm os pontos (orçamento, cargo da Fase 3)?
> - Os times da IA também trocam de posição no draft quando a RED-17 tiver trocas?
>
> ## Pronto quando
>
> - Spec e plano aprovados com essas decisões; a implementação vem depois da free agency e das renovações da RED-17.

**Decisions agreed with the owner on 2026-11-13**:

- Cut: the draft without scouting. The class, the order, the board with a rating range and a potential
  grade, the coach's pick or auto-pick, the AI's picks, "sim to my pick" and pick by pick, slot
  contracts and undrafted prospects going to free agency. Scouting points and the combine become a
  new issue.
- When: the draft happens after "Start the next season" and before week 1. The offseason keeps
  running in one step, without generating rookies, and the new year opens with its class; week 1 waits
  for the draft to end, and free agency stays open during it. The offseason in stages is out.
- Resumable: every pick is saved when it is made, and the coach can leave and come back to the current
  pick.
- Open questions of the issue: resumable is answered above; scouting cost is out with scouting; draft
  pick trades belong to RED-104 (trades). Renewals (RED-105) are not a dependency of the draft.

## Design source

Artboards on the Design canvas "Redzone Boss Admin", page "Carreira", drawn by this issue from
x=26600 and shown to the owner before `/speckit-plan`: `Draft · página` (states on the clock, waiting
and complete, in the Tweaks), `HQ · bloco do draft` (states up next, on the clock and complete),
`Topo do jogo durante o draft` and their phone versions (`Draft · celular`, `HQ · draft, celular`).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Make my pick (Priority: P1)

After the offseason opens the new year, the coach opens the Draft and sees the big board: the
prospects still available, each with position, age, college, a rating range and a potential grade.
When his pick comes, he drafts a prospect from the board or lets auto-pick choose. The rookie joins
his team on the slot's contract, and his real rating shows.

**Why this priority**: Picking is the reason for the draft and the part the coach plays.

**Independent Test**: Start a draft where the coach holds the first pick, draft a prospect: he leaves
the board, joins the coach's team with the slot salary and four years, and the next team is on the
clock.

**Acceptance Scenarios**:

1. **Given** the coach is on the clock, **When** he drafts a prospect from the board, **Then** the
   prospect joins his team with the slot's salary and contract length, leaves the board, and the
   next pick starts.
2. **Given** the coach is on the clock, **When** he uses auto-pick, **Then** the best available
   prospect weighted by his team's needs is drafted, the same one every time for the same state.
3. **Given** the board, **When** the coach filters by position group, **Then** only the available
   prospects of that group are listed, best rank first.
4. **Given** a prospect on the board, **When** it is read, **Then** it shows a rating range that
   contains the real rating and a potential grade, never the real rating; once drafted, the real
   rating shows.
5. **Given** the slot salary would take the coach's team above the salary cap, **When** he tries to
   draft, **Then** the pick is refused with the cap space he needs, and he may release a player from
   the Roster or pass the pick.

---

### User Story 2 - Follow the draft (Priority: P1)

While other teams pick, the coach chooses how to move: one pick at a time, until his next pick, or
to the end. The page shows who is on the clock, the latest picks (his marked), his seven picks and
his team's needs. He can leave and come back to the same pick.

**Why this priority**: Without moving the other 31 teams the draft never reaches the coach, and 224
picks one by one would be tedious without the shortcuts.

**Independent Test**: With the coach holding pick 14, "sim to my pick" makes picks 1 to 13 for the AI
and stops with the coach on the clock; reloading the page shows the same state.

**Acceptance Scenarios**:

1. **Given** another team is on the clock, **When** the coach asks for the next pick, **Then** that
   team makes exactly one pick and the feed shows it.
2. **Given** another team is on the clock, **When** the coach asks to sim to his pick, **Then** every
   pick before his is made by the AI and the draft stops with him on the clock.
3. **Given** the draft in progress, **When** the coach asks to sim to the end, **Then** every
   remaining pick is made, the coach's ones by auto-pick, and the draft completes.
4. **Given** a draft in progress, **When** the coach leaves and opens it again, **Then** it resumes at
   the same pick with the same picks made.
5. **Given** two requests for the same pick at the same time, **When** both arrive, **Then** only one
   pick is made.

---

### User Story 3 - The draft's place in the year (Priority: P1)

"Start the next season" ages the league and retires players without generating replacements, opens
the new year and creates its class and its order. The Central shows the draft block, the career bar
shows the Draft tab, and week 1 waits until the draft is complete. When it ends, the undrafted
prospects become free agents, the other teams fill their holes and trim to the roster limits.

**Why this priority**: It replaces today's automatic rookies; without it the draft has no class and
no slot in the season.

**Independent Test**: Finish a season, start the next one: no rookies are generated, a class of the
named size exists with a 224-pick order, and week 1 cannot be played; after the last pick, week 1
opens and the undrafted prospects are in the free agent pool.

**Acceptance Scenarios**:

1. **Given** a completed season, **When** the coach starts the next one, **Then** retired players
   leave their teams without a replacement, and the new year has a class and a 7-round order of 32
   picks.
2. **Given** the order, **When** it is read, **Then** the non-playoff teams pick first by record
   (worst first), then the playoff teams by the round they lost in, the champion last; ties go to the
   weaker strength of schedule and then to a draw seeded by the career and year.
3. **Given** the draft is not complete, **When** the coach tries to play or simulate week 1, **Then**
   it is refused with a link to the draft, and the Central shows the draft block.
4. **Given** the last pick is made, **When** the draft completes, **Then** the undrafted prospects
   become free agents of the career, the other teams sign free agents for their holes within their
   cap and limits, and week 1 opens.
5. **Given** a team above the roster limits after the draft, **When** week 1 is about to start,
   **Then** the other teams release their lowest-value non-starters until within the limits; the
   coach is warned in the Central and the draft summary and his team is trimmed the same way only if
   he has not trimmed it himself.
6. **Given** a career whose new year opened before this feature, **When** it is read, **Then** it has
   no draft, nothing waits for one, and week 1 plays as today.

---

### User Story 4 - See the class I drafted (Priority: P2)

When the draft is complete, the page shows the coach's rookie class: pick, player, position, real
rating, potential grade and contract, and the Central block shows the rookies signed and the rookie
payroll.

**Why this priority**: Closing the loop matters, but the picks already show in the Roster.

**Independent Test**: Complete a draft: the class lists the seven picks (or fewer when one was
passed) with contracts that add up to the rookie payroll shown in the Central.

**Acceptance Scenarios**:

1. **Given** a complete draft, **When** the coach opens it, **Then** he sees his class with real
   ratings and slot contracts, and links to the Roster and to the undrafted free agents.
2. **Given** a complete draft, **When** the Central is read, **Then** the draft block shows the
   rookies signed, the rookie payroll and the top pick, and the Draft tab leaves the career bar
   after week 1.

### Edge Cases

- The coach is fired (RED-14) during the draft: his career's draft keeps the state; the new team
  picks with the slots of the team he takes over.
- Two prospects with the same name in one career: names come from the checked name list, and a name
  already used in the career is not reused.
- A position runs out of prospects: auto-pick and the AI fall back to the best available at any
  position.
- The coach's team has no cap space for any slot salary and passes every pick: the draft still
  completes.
- A team ends the draft with a position that has no player: the AI's free agent signings after the
  draft fill it first; for the coach, the lineup rules that exist today apply.
- The career is in the middle of a draft when the release that adds it ships: does not happen, since
  only years opened after the release get a draft.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Starting the next season MUST no longer generate a rookie for each retired player; it
  MUST generate the new year's draft class and draft order for the career in the same transaction
  that opens the year.
- **FR-002**: The class MUST hold a named number of prospects (about 260), with a named position
  distribution close to the NFL's, ages from 21 to 23, names from the checked name list not yet used
  in the career, a hidden real rating, a potential grade and a visible rating range that always
  contains the real rating; the same career and year MUST always produce the same class.
- **FR-003**: The order MUST have 7 rounds of 32 picks built from the completed season: non-playoff
  teams by record (worst first), then playoff teams by elimination round, champion last; ties broken
  by the weaker strength of schedule, then by a draw seeded by the career and year. The same round
  order repeats in every round.
- **FR-004**: A pick MUST move the prospect to the picking team with the slot's salary and contract
  length from a named slot scale, reveal his real rating, and advance the draft, in one transaction
  that locks the draft so that one pick is made per slot.
- **FR-005**: A pick whose slot salary would take the team above the salary cap MUST be refused for
  the coach, with the space needed; the coach MAY pass that pick. The AI and auto-pick MUST pass a
  pick they cannot afford.
- **FR-006**: The AI's pick and auto-pick MUST be a pure function: the best available prospect by the
  midpoint of his rating range and his potential grade, weighted by the team's needs at his position,
  with named weights; the AI MUST NOT see the real rating.
- **FR-007**: The coach MUST be able to make one pick, sim to his next pick, or sim to the end (his own
  picks by auto-pick); the draft state MUST survive leaving and coming back.
- **FR-008**: No game of the new season MUST start while the draft is not complete; the refusal MUST
  point to the draft.
- **FR-009**: Completing the draft MUST turn the undrafted prospects into free agents of the career
  and run the other teams' free agent signings so they fill their holes within their cap and limits.
- **FR-010**: Before week 1, each other team above the roster limits the market uses (53 active plus
  16 on the practice squad) MUST release its lowest-value non-starters, where value weighs rating and
  potential, until within them; the coach's team MUST be warned and trimmed the same way only when
  still above the limits at week 1.
- **FR-011**: The Central MUST show a draft block (up next, on the clock or in progress, complete)
  and the career bar MUST show a Draft tab while the year's draft exists and week 1 has not been
  played.
- **FR-012**: Every draft action MUST be refused for a dismissed coach, for a career that is not the
  player's, and for a pick that is not the coach's.
- **FR-013**: Class generation, the order, the slot scale, the range, the AI's pick and the trim MUST
  be pure functions with named values and tests.
- **FR-014**: The migration MUST be safe for the previous release running on the new schema: new
  tables, or new columns with defaults only.

### Key Entities _(include if feature involves data)_

- **Draft**: one per career and year; its state (open, complete) and the current pick.
- **Draft pick**: round, pick number in the round, overall number, the team that owns it, and what
  happened (the prospect drafted, passed, or not yet made).
- **Prospect**: a player of the career's class with no team until drafted; his hidden real rating,
  potential grade, rating range, rank on the board, and whether he was drafted.
- **Slot scale**: the salary and contract length of each overall pick.

## Measurement _(mandatory)_

- **Events**: `draft_viewed` (browser; draft state `on_clock`, `waiting` or `complete`),
  `draft_pick_made` (server; `by` `coach` or `auto`, `round`, `position`), `draft_pick_passed`
  (server; `reason` `no_cap_space` or `coach`), `draft_simulated` (server; `mode` `next`,
  `to_my_pick` or `to_end`, `picks` made), `draft_completed` (server; `rookies` signed).
- **Features**: `draft` in `feature_used`.
- **Dashboards**: on the engagement dashboard: draft views per day and state, coach picks by `by`,
  simulations by mode, and drafts completed per day.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Every completed draft has exactly 224 slots, each either drafted or passed, and no
  prospect is drafted twice (checked by a test over many seeded drafts).
- **SC-002**: No pick ever leaves a team above the salary cap.
- **SC-003**: The same career, year and sequence of coach actions always produce the same class,
  order and picks.
- **SC-004**: "Sim to the end" of a full draft completes within the time of one server request the
  game already allows for simulating a week.
- **SC-005**: Week 1 never starts while a draft is open, and always starts once it is complete.
- **SC-006**: The real rating of a prospect is never sent to the browser before he is drafted.

## Assumptions

- Scouting points, the combine and pro days are out; the rating range has a fixed width for every
  prospect in this version, and a new Linear issue holds scouting.
- Pick trades and AI teams trading up or down belong to RED-104; compensatory picks are out.
- The coach's expiring contracts keep their automatic renewal until RED-105.
- Prospects live in the draft's own table until drafted, so no market read sees them or their real
  rating; a drafted prospect becomes a `players` row with the career's id and a `career_players` row
  like today's generated rookies, and the undrafted become free agents when the draft completes.
- The slot scale goes from a named first-pick salary down to the rookie minimum, four years for every
  pick; the numbers are guesses to tune by playing.
- Team needs come from the positions where the team has fewer players than the starters it fields,
  plus positions whose starters are old; the weights are named and tuned by playing.
- The free agency window stays open during the draft, as the market already opens it before week 1.
- A career whose new year was opened before this release has no draft that year; its next offseason
  has one.
- Team names, logos and records in the screens are the ones already in the game; the prospects,
  teams and salaries in the artboards are examples, the server fills the real ones.
