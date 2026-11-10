# Feature Specification: Press conferences

**Linear**: RED-15 (https://linear.app/redzonegame/issue/RED-15/coletivas-de-imprensa)

**Feature Branch**: `lpansarini/red-15-coletivas-de-imprensa`

**Created**: 2026-11-10

**Status**: Draft

**Input**: User description: "RED-15: Coletivas de imprensa."

## Original Issue

**RED-15: Coletivas de imprensa**

Team RedzoneGame · project Modo Carreira · milestone Fase 3 · Cargo e imprensa · label Feature ·
created 2026-10-06 · no comments.

> ## Contexto
>
> Na referência, entrevistas aparecem como decisão pendente na Central. Cada resposta tem um tom e mexe na confiança da diretoria, da torcida e do elenco. Aqui, elas viram coletivas de imprensa e mexem nas confianças do cargo (RED-14).
>
> ## Escopo
>
> - Perguntas ligadas ao momento: antes e depois de jogos, sequência de vitórias ou derrotas, troca de jogador, lesão de um titular.
> - Quatro respostas por pergunta, cada uma com um tom visível: confiante, humilde, cobrança ou evasivo. O efeito só aparece depois de responder.
> - Repetir o mesmo tom rende menos, para incentivar variar.
> - A pergunta expira se o jogador não responder até o próximo jogo.
>
> ## Pronto quando
>
> - As coletivas aparecem como decisão pendente na Central.
> - Responder mexe nas confianças do cargo.
> - As regras de efeito e de repetição têm teste.

## Design source

Artboards on the Design canvas "Redzone Boss Admin", page "Carreira" (to be drawn and shown to the
owner before `/speckit-plan`): `HqPress` (the pending decision on the Central, 720 px), `HqPressAnswered`
(the same block after answering, with the effect shown) and `HqPressPhone` (400 px).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Answer the press (Priority: P1)

After a game of their team, the player finds a press question on the Central as a pending decision.
It has four answers, each with a visible tone (Confident, Humble, Demanding, Evasive) and no hint of
its effect. Picking one sends the answer; the block then shows what it did to the owner's, the
fans' and the locker room's trust.

**Why this priority**: It is the whole feature, and it stands alone: with only this story the player
already has a choice that matters after every game.

**Independent Test**: Advance a week with a career, open the Central: a press question is pending
with four answers; answer one: the trust values of the job block change by the effect shown.

**Acceptance Scenarios**:

1. **Given** a career whose week was just closed with a game of its team, **When** the player opens
   the Central, **Then** one press question about that game is pending, with four answers of four
   different tones and no effect shown.
2. **Given** a pending question, **When** the player answers, **Then** the question is answered once,
   the block shows the effect on each of the three trusts, and the job block shows the new values.
3. **Given** an answered question, **When** the player reloads the Central, **Then** the effect is
   still shown and the answer cannot be changed or sent again.
4. **Given** any answer, **When** it is applied, **Then** each trust stays between 0 and 100.

---

### User Story 2 - Variety is rewarded (Priority: P1)

Using the same tone again and again earns less: the effect of an answer shrinks with how often its
tone was used in the latest answers, so a player who is always Confident gains little and is pushed
to vary.

**Why this priority**: The issue names it as a rule that needs a test, and it is what keeps the
choice from collapsing into one best answer.

**Independent Test**: Answer four questions in a row with the same tone: each effect is no larger
than the one before, and the fourth is under half of the first; a different tone then gets the full
effect of its own.

**Acceptance Scenarios**:

1. **Given** no earlier answer, **When** a tone is used, **Then** its effect is the full one.
2. **Given** the last answer used the same tone, **When** it is used again, **Then** its effect is
   smaller than the first time.
3. **Given** the last two answers used the same tone, **When** it is used a third time, **Then** its
   effect is smaller than the second time.
4. **Given** several answers of one tone, **When** another tone is used, **Then** that tone gets its
   full effect, unaffected by the first tone's repeats.

---

### User Story 3 - Questions that fit the moment (Priority: P2)

The question depends on what just happened: after a win, after a loss, after a blowout, during a run
of wins or losses, and before the very first game of a season.

**Why this priority**: It makes the questions feel alive, but a single kind of question would already
make the answers work.

**Independent Test**: Close a week after a win, a loss and a third loss in a row, and check the
three questions are of three kinds that name the game.

**Acceptance Scenarios**:

1. **Given** a win, **When** the week closes, **Then** the question is of the after-win kind and
   names the opponent and the score.
2. **Given** a loss, **When** the week closes, **Then** the question is of the after-loss kind.
3. **Given** three or more wins (or losses) in a row, **When** the week closes, **Then** the question
   is about the streak, in place of the after-game one.
4. **Given** a new career, **When** it starts, **Then** a before-the-first-game question is pending.

---

### User Story 4 - A question that is not answered expires (Priority: P2)

A pending question that is not answered by the time the team's next game is recorded expires, with no
effect, and the new question takes its place. There is never more than one pending question.

**Why this priority**: It keeps the Central from piling decisions up, and is in the issue.

**Independent Test**: Leave a question unanswered, close the next week: the old one is expired and a
new one is pending.

**Acceptance Scenarios**:

1. **Given** an unanswered question, **When** the next game of the team is recorded, **Then** it is
   expired, no trust changes and a new question is pending.
2. **Given** an expired question, **When** the player tries to answer it, **Then** the answer is
   refused.

---

### Edge Cases

- A bye week records no game, so no new question appears and the pending one stays.
- A dismissed career gets no new question while it has no team; its pending question expires.
- A career that accepted an offer starts with no pending question and gets the next one after the
  new team's next game.
- Recording the same week twice makes one question, not two.
- A question can only be answered by the career that owns it.
- Answering at the same time twice (two tabs) applies the effect once.
- Careers that exist before this feature get their first question after the next game recorded.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: When a game of the career's team is recorded, the system MUST create one press question
  about it and expire any pending one; at most one question is pending per career at any time.
- **FR-002**: A question MUST have a kind (before the first game, after a win, after a loss, after a
  blowout either way, win streak, loss streak), the facts it names (opponent, score, streak length)
  and exactly four answers, one of each tone: Confident, Humble, Demanding, Evasive.
- **FR-003**: The tone of an answer MUST be visible before answering and its effect MUST NOT be.
- **FR-004**: Answering MUST apply to the trust values of the career's team a change in each of the
  three, from the kind of question and the tone, held between 0 and 100, and MUST show it afterwards.
- **FR-005**: The change of a tone MUST be scaled by how many of the latest three answers used the
  same tone: none keeps it, one, two and three of them cut it to 60%, 30% and 20%.
- **FR-006**: A question MUST be answered at most once, only by the career that owns it, and only
  while pending.
- **FR-007**: A question not answered when the next game of the team is recorded MUST expire with no
  effect on the trust.
- **FR-008**: The Central MUST show the pending question as a decision with its four answers, and the
  latest answered one with its effect until the next question replaces it.
- **FR-009**: The effect of an answer MUST be counted by the job rules: the next game's trust update
  starts from the values after the answers.
- **FR-010**: The rules (effect by kind and tone, repetition, the choice of the question) MUST be pure
  functions with named values, and the texts MUST live in data files apart from the rules.
- **FR-011**: The migration MUST be safe for the previous release running on the new schema: only a
  new table.

### Key Entities _(include if feature involves data)_

- **Press question**: one conference of a career: its kind and facts, its week, its state (pending,
  answered, expired) and, once answered, the tone chosen and the change it made.
- **Tone**: Confident, Humble, Demanding or Evasive; the repetition rule looks at the latest three.

## Measurement _(mandatory)_

- **Events**: `press_question_viewed` (browser; kind), `press_answered` (server; kind, tone,
  repeats of that tone among the latest three, total change), `press_question_expired` (server; kind).
- **Features**: `press_conference` in `feature_used`.
- **Dashboards**: on the engagement dashboard: answers by tone, answered against expired by week,
  and the repeats of a tone when answering.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In a simulated season, a pending question exists after every game of the career team
  and never two at once.
- **SC-002**: Across the four tones and every kind, the effect of a first answer stays between -6 and
  +6 on each trust, and no tone is best for every kind (each tone has the largest total effect in at
  least one kind).
- **SC-003**: Four answers in a row of one tone lose at least 50% of the first effect by the fourth.
- **SC-004**: The Central shows the question with at most one extra database read.

## Assumptions

- Questions about injuries and player trades are left out: the league does not generate those
  events yet. Their kinds can be added later without changing the rules.
- Answers are written in English in a data file, with the opponent and the score filled in; there is
  one wording per kind and tone to start.
- The effect table and the repetition factors are first guesses to tune by playing, and live in
  named constants like the job thresholds.
- Press effects count through the career's trust of RED-14; there is no separate press standing.
- The job page does not list the answers in this version; the Central block shows the latest one.
