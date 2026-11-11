# Feature Specification: Coach ranking

**Linear**: RED-19 (https://linear.app/redzonegame/issue/RED-19/ranking-de-tecnicos)

**Feature Branch**: `lpansarini/red-19-ranking-de-tecnicos`

**Created**: 2026-11-10

**Status**: Draft

**Input**: User description: "RED-19: Ranking de técnicos."

## Original Issue

**RED-19: Ranking de técnicos**

Team RedzoneGame · project Modo Carreira · milestone Fase 5 · Social · label Feature ·
created 2026-10-06 · no comments.

> ## Contexto
>
> Na referência, cada jogo do clube vale pontos, e um ranking público mostra os melhores técnicos da semana, da melhor temporada e da carreira. Vencer com um time mais fraco que os rivais rende mais, então dá para chegar ao topo começando de baixo. Depende de uma carreira por usuário (RED-11) e do servidor no ar (RED-18).
>
> ## Escopo
>
> - Pontos por jogo calculados pelo servidor: vitória, empate e derrota, com bônus quando o time é mais fraco que o adversário (OVR) e peso maior nos playoffs.
> - Ranking da semana (zera toda segunda), da melhor temporada e da carreira.
> - Página pública do ranking com o pódio, a posição de cada técnico e quanto ele subiu ou desceu.
> - O usuário pode sair do ranking pelo perfil.
>
> ## Pronto quando
>
> - Os pontos de uma semana jogada aparecem no ranking.
> - As regras de pontuação têm teste.

## Design source

Artboards on the Design canvas "Redzone Boss Admin", page "Carreira" (to be drawn and shown to the
owner before `/speckit-plan`): `Ranking` (the public page, 1440 px, with its three boards),
`RankingPhone` (400 px) and `ProfileRanking` (the visibility switch on the profile).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Earn points for every game (Priority: P1)

Each game of a coach's team is worth points: a win is worth the most, a tie half of it, a loss
nothing. A win (or tie) against a stronger team, by roster rating, earns a bonus, and games in the
playoffs count double. The server computes them when the game is recorded, so the same game never
counts twice.

**Why this priority**: Every board is built from these points; without them there is nothing to rank.

**Independent Test**: Record a won game against a stronger team, a won game against a weaker team, a
tie and a loss: the points are in that order, a loss is zero, and recording the same game again changes
nothing.

**Acceptance Scenarios**:

1. **Given** a won game against a team of the same rating, **When** it is recorded, **Then** the coach
   earns the base win points and no bonus.
2. **Given** a won game against a team rated much higher, **When** it is recorded, **Then** the points
   are higher than the base win by a bonus that grows with the rating gap, up to a cap.
3. **Given** a won game against a weaker team, **When** it is recorded, **Then** the coach earns the base
   win points only: beating a weaker team never earns a bonus.
4. **Given** a loss, **When** it is recorded, **Then** the coach earns zero points.
5. **Given** a playoff game, **When** it is recorded, **Then** its points are double those the same
   result earns in the regular season.
6. **Given** a game already recorded, **When** the week is recorded again, **Then** the coach's points
   do not change.

---

### User Story 2 - See the three boards (Priority: P1)

A public page shows the ranking of the coaches in three boards: this week (it starts again every
Monday), the best season and the whole career. The three best of each board are on a podium, the rest
in a table with their position, the points, the team and how many places they went up or down.

**Why this priority**: It is the visible part of the feature and the point of the issue.

**Independent Test**: With coaches who played games on different days, open the page without signing
in: each board lists them in order of points, and the week board has none of last week's points.

**Acceptance Scenarios**:

1. **Given** coaches with points this week, **When** anyone opens the page, **Then** the week board
   lists them from the most points to the least, with the first three on the podium.
2. **Given** a new calendar week (Monday), **When** the week board is read, **Then** it counts only the
   games recorded since that Monday.
3. **Given** a coach whose several seasons have different totals, **When** the season board is read,
   **Then** it shows their best single season.
4. **Given** a coach with several seasons, **When** the career board is read, **Then** it shows the
   sum of all their games.
5. **Given** a coach who moved up since the last comparison, **When** the page is read, **Then** the
   row shows how many places up (or down, or no change, or new).
6. **Given** two coaches with the same points, **When** the board is read, **Then** the one who reached
   them first is ahead, and the order never changes between two reads.

---

### User Story 3 - Stay out of the ranking (Priority: P2)

A player can leave the ranking from the profile and come back. While out, their name and points are not
on any board, but their points are kept.

**Why this priority**: It is a privacy choice in the issue, and the boards work without it.

**Independent Test**: Turn the switch off: the coach disappears from the three boards; turn it on: they
are back with the same points.

**Acceptance Scenarios**:

1. **Given** a visible coach, **When** the player turns the profile switch off, **Then** they are in
   none of the three boards and the rows below move up.
2. **Given** a coach who left the ranking, **When** they turn the switch on again, **Then** they are back
   with all the points they earned in between.
3. **Given** a new account, **When** it plays, **Then** it is visible by default.

---

### User Story 4 - Find yourself (Priority: P3)

A signed-in coach sees their own row highlighted on each board, and their position and points above
the table even when they are far from the top.

**Why this priority**: A comfort for the many coaches outside the first rows.

**Independent Test**: Sign in as a coach outside the top rows: their row is highlighted and their
position is shown at the top.

**Acceptance Scenarios**:

1. **Given** a signed-in visible coach, **When** they open a board, **Then** their row is highlighted
   and their position and points are shown above the table.
2. **Given** a visitor who is not signed in, **When** they open the page, **Then** nothing is
   highlighted and nothing asks them to sign in.

---

### Edge Cases

- A board with no coach yet shows an empty state that says the ranking starts with the first game.
- A coach with no point this week is not on the week board, but is on the others.
- A tie in points is broken by who reached them first, then by username, so the order is stable.
- Coaches who left the ranking keep their points and their place in the season and career totals when
  they return.
- A dismissed coach that took another team keeps earning for the same career with the new team; the
  rating gap uses the team coached in the game.
- Careers that played before this feature have no points for those games; there is no backfill.
- A game recorded by the admin fast-forward counts like any other recorded game, but an admin's account is not on the boards.
- Names are the usernames the players chose, shown as they are.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: When a game of a career's team is recorded, the system MUST give that career points for
  it, once: base 10 for a win, 5 for a tie and 0 for a loss; a win or tie against a team of higher roster
  rating adds a bonus of 1 point for each rating point of difference, at most 10 for a win (5 for a tie);
  a playoff game's points are doubled.
- **FR-002**: A game's points MUST be stored with the base, the bonus, the multiplier and the rating
  gap that made them, and MUST NOT change after they are stored.
- **FR-003**: The week board MUST sum the points of games recorded since the latest Monday 00:00 UTC;
  the season board MUST show each coach's best single career season; the career board MUST show the
  sum of all the coach's games.
- **FR-004**: Each board MUST list coaches by points, highest first, with a stable tie-break (who
  reached the points first, then the username), and each row MUST show the position, the username, the
  team, the points and the change in places.
- **FR-005**: The change in places MUST compare the week board with last week's and the season and
  career boards with how they stood when the current week began, and show "new" for a coach who was not
  on the earlier board.
- **FR-006**: The page MUST be public: readable without an account and while the game is closed to the
  public.
- **FR-007**: A player MUST be able to leave and re-enter the ranking from the profile; a coach who
  left MUST be absent from every board and keep their points. Accounts on the admin list MUST be
  absent too, whatever their switch says.
- **FR-008**: A signed-in coach MUST see their own row highlighted and their position above the table.
- **FR-009**: The rules (points, bonus cap, playoff multiplier, week start, tie-break, change in
  places) MUST be pure functions with named values.
- **FR-010**: The migration MUST be safe for the previous release running on the new schema: a new
  table and a column with a default.

### Key Entities _(include if feature involves data)_

- **Game points**: what one game of one career earned: its base, bonus, multiplier, rating gap and
  when it was recorded.
- **Ranking board**: week, season or career; a list of coaches with position, points, team and change.
- **Visibility**: whether a player's coach is on the boards.

## Measurement _(mandatory)_

- **Events**: `ranking_viewed` (browser; board `week`, `season` or `career`, `signed_in`),
  `ranking_visibility_changed` (server; `visible`).
- **Features**: `ranking` in `feature_used`.
- **Dashboards**: on the engagement dashboard: views of the ranking by board and by day, and how many
  players left and re-entered it.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A win against a stronger roster earns more than a win against a weaker one, and a win
  with a weaker roster can out-score a win with a stronger one against the same rival (checked on the
  points rule, not on a simulated season).
- **SC-002**: The week board never counts a game recorded before the latest Monday 00:00 UTC.
- **SC-003**: The order of a board never changes between two reads with no new game.
- **SC-004**: The page shows a board of 100 coaches with a constant number of database reads, however
  many coaches there are.

## Assumptions

- A game's "week" is the real calendar week in which it was recorded, in UTC, not the season's week.
- "Career" ranks the sum of all the points the player earned in all their careers, since one player can
  restart; this is simple to change if the owner prefers the current career only.
- Rating is the lineup strength already used by the Central (average of the starters' overall ratings)
  at the moment the game is recorded.
- Only a default of "visible" is needed for the switch; there is no moderation of usernames in this
  version.
- Each board shows the top 100 coaches.
- Dismissed careers and careers fast-forwarded by an admin count like any other; the admins' own
  accounts are kept off the boards, since they test with fast-forward.
