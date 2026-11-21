# Feature Specification: Players on the live field

**Linear**: RED-21 (https://linear.app/redzonegame/issue/RED-21/campo-2d-com-os-jogadores-na-partida)

**Feature Branch**: `lpansarini/red-21-campo-2d-com-os-jogadores-na-partida`

**Created**: 2026-11-21

**Status**: Draft

**Input**: User description: "RED-21: Campo 2D com os jogadores na partida. Draw the 22 players and the ball on the live game's field from each play the server decided (formation, route, tackle point); the drawing never changes the result; speeds and a replay of the play replace the current highlight."

## Original Issue

**RED-21: Campo 2D com os jogadores na partida**

Team RedzoneGame · project Modo Carreira · milestone Fase 6 · Partida em campo · label Feature ·
created 2026-10-06 · no comments.

> ## Contexto
>
> Hoje o campo do jogo ao vivo é feito em CSS, com a bola e o realce da jogada, sem jogadores. A referência desenha a partida inteira em Canvas 2D, com perspectiva de TV, a partir de quadros que o servidor simula. É uma ideia para o futuro, sem pressa e sem obrigação de seguir aquela animação.
>
> ## Escopo
>
> - Desenhar em Canvas os 22 jogadores e a bola a partir do resultado de cada jogada que o servidor decidiu: formação, rota, ponto do tackle.
> - O desenho nunca muda o resultado: só mostra o que o servidor já decidiu.
> - Velocidades e replay do lance, no lugar do realce atual.
>
> ## Pronto quando
>
> - Uma jogada de corrida e uma de passe aparecem no campo de forma coerente com o texto da narração e com as jardas ganhas.

## Design source

Artboards on the Design canvas "Redzone Boss Admin", page "Carreira", drawn by this issue and shown to
the owner before `/speckit-plan`: `Live · Campo com jogadores` (the field card during a pass play:
both teams lined up, the routes, the ball in the air, the receiver and the tackler named; Tweaks for
the moment of the play, run or pass, the replay and the theme; the Replay button animates the play),
`Live · Replay do lance em câmera lenta` (a run replayed in slow motion, with the REPLAY badge) and
`Live · Campo com jogadores, celular, tema claro`, from x=37800. The field stays seen from above, as
today; the TV perspective is RED-76.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - See the play happen with the players (Priority: P1)

During a live game, after each snap of a run or a pass, the coach sees both teams on the field: the
offense lined up in a formation and the defense facing it. The play then unfolds: on a run the ball
carrier takes the handoff and runs to where he is tackled; on a pass the quarterback drops back,
the receivers run their routes, the ball flies to the receiver who catches it (or falls incomplete,
or is intercepted), and he runs on to where he is brought down. Where the play ends, its yards and
the players named match the play-by-play text.

**Why this priority**: It is the issue's "done" criterion: a run and a pass shown on the field in a
way that agrees with the narration and the yards gained.

**Independent Test**: Play a live game until a run and a completed pass happen; for each, the ball
ends on the yard line the narration gives, the ball carrier or receiver drawn is the one the
narration names, and the play's yards match the line of scrimmage moving on the field.

**Acceptance Scenarios**:

1. **Given** a run of N yards, **When** the snap is shown, **Then** the ball carrier starts behind
   the line of scrimmage, runs to the side the play went, and stops N yards past the line, where a
   defender meets him.
2. **Given** a completed pass, **When** the snap is shown, **Then** the receiver named in the
   narration runs a route, the ball reaches him at the catch spot, and he is brought down at the
   spot that gives the play's yards.
3. **Given** an incomplete pass, **When** the snap is shown, **Then** the ball lands near the
   targeted receiver and no one runs after it; the line of scrimmage stays where it was.
4. **Given** a sack, **When** the snap is shown, **Then** a defender reaches the quarterback behind
   the line, at the spot that gives the yards lost.
5. **Given** an interception, **When** the snap is shown, **Then** the defender named in the
   narration catches the ball and the possession changes on the field.
6. **Given** the same snap shown twice (live and replayed), **Then** every player and the ball move
   the same way both times.
7. **Given** any of the 22 players on the field, **When** the coach hovers him (or taps him on a
   phone), **Then** a label shows his number, name, position, rating and team, and the player is
   highlighted; it disappears when the pointer leaves him.

---

### User Story 2 - The drawing only shows what the server decided (Priority: P1)

The formation, the routes, which players take part and where the play ends are decided with the
play, on the server, and sent with it. The field never decides anything: a game played with the new
field has exactly the same results, yards, scores and statistics as before.

**Why this priority**: The issue says the drawing never changes the result, and the project's rule
is that the browser never invents or fills in a play.

**Independent Test**: Simulate the same seeded game before and after this feature: every play's
result, yards, players credited and the final score are identical.

**Acceptance Scenarios**:

1. **Given** a seeded game, **When** it is simulated with and without the new play details,
   **Then** every result, yard, player credit and score is the same.
2. **Given** a play, **When** the browser draws it, **Then** the players named (passer, receiver or
   ball carrier, tackler, interceptor) are the ones the server credited for that play.
3. **Given** a play whose details are missing (an older play, a reopened game, a game watched from
   the bracket), **When** it is shown, **Then** the field shows the ball's path as it does today,
   with no invented players.

---

### User Story 3 - Replay the last play, in slow motion if wanted (Priority: P2)

After a snap, the coach can watch the last play again with a Replay control, at normal speed or in
slow motion. The automatic play follows the game speed: short at fast, complete at detailed. The
replay never moves the game on and never shows plays older than the last one.

**Why this priority**: The issue asks for speeds and a replay; the automatic play of User Story 1
works without them.

**Independent Test**: After a pass, press Replay: the same play runs again from the snap; choose slow
motion: it runs at a slower pace; the next snap does not start until the replay ends.

**Acceptance Scenarios**:

1. **Given** a snap has been shown, **When** the coach presses Replay, **Then** the same play runs
   again from the line-up to the end, and the scoreboard and the play-by-play do not change.
2. **Given** a replay, **When** the coach chooses slow motion, **Then** the replay runs at a slower,
   steady pace until it ends.
3. **Given** a replay is running, **When** the game would move on to the next snap, **Then** the next
   snap waits until the replay ends or is closed.
4. **Given** the game speed is fast, **When** a snap is shown, **Then** the play is shown briefly;
   **given** detailed, **Then** it is shown in full, line-up included.
5. **Given** "Sim to End" or the instant speed, **When** plays are decided, **Then** none is animated,
   as today.
6. **Given** the coach prefers reduced motion, **When** a play is shown, **Then** the field jumps to
   the play's end with the players in place, and Replay does the same.

---

### Edge Cases

- A play type outside this issue (punt, field goal, kickoff, extra point, two-point try, kneel,
  spike) keeps today's ball scene, with no players.
- A penalty that wipes out a play shows the play's line-up and no movement past the line.
- A fumble lost on a run shows the carrier reaching the spot and the possession changing there.
- A touchdown run or catch ends in the end zone, with the existing touchdown effects.
- A safety on a sack or a run ends in the offense's own end zone.
- The two-minute and overtime situations show plays the same way.
- Players are drawn in their team's colors, readable on the field in light and dark themes (as the
  current colors are, RED-67).
- On a phone the field keeps its proportions and all 22 players stay visible; names appear only for
  the players the play names.
- The field must keep a steady frame rate on a mid-range phone; when it cannot, it shows the play's
  end without animating.
- A live game reopened after leaving shows the next snaps with players; the plays before it are not
  replayed (as today).

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: The system MUST draw the 22 players and the ball on the live field for runs, passes,
  screens, draws, play action passes, quarterback sneaks, sacks and interceptions.
- **FR-002**: For each of those plays the server MUST decide and send, with the play: the 22 players
  on the field, the offense's formation, the defense's alignment, the route of each eligible
  receiver, the players involved (passer, ball carrier or targeted receiver, tackler or sacker,
  interceptor), the pass depth, the catch or landing spot and the spot where the play ends.
- **FR-003**: The details of FR-002 that are decorative (formation, alignment, routes, positions of
  players not involved) MUST be drawn from a random stream separate from the one that decides the
  play, so the play's result, yards, credited players, statistics and score never change.
- **FR-004**: The spot where the play ends, the catch spot and the players named MUST agree with the
  play's yards, result and play-by-play text.
- **FR-005**: The same play MUST always be drawn the same way, live and in a replay.
- **FR-006**: The automatic play MUST replace today's highlight for the play types of FR-001, follow
  the game speed (brief at fast, complete at detailed), and not run at instant or during "Sim to End".
- **FR-007**: The system MUST offer a Replay of the last play, at normal speed and in slow motion; a
  replay MUST not change the game state, and the next snap MUST wait for it to end or be closed.
- **FR-008**: A play without the details of FR-002 MUST be shown as today, with the ball only.
- **FR-009**: Punts, field goals, kickoffs, extra points, two-point tries, kneels and spikes MUST keep
  today's scene.
- **FR-010**: With reduced motion preferred, the field MUST show each play's end state without
  animating it.
- **FR-011**: The field MUST keep the team colors readable on the field in both themes and keep all
  22 players visible at phone width.
- **FR-012**: The system MUST send the analytics events the Measurement section names and add them
  to the engagement dashboard.
- **FR-013**: Hovering a player on the field (tapping him on a touch screen) MUST show his number,
  name, position, rating and team, at any moment of the play, live or in a replay, and highlight
  him on the field.

### Key Entities

- **Play details**: what the server sends with a play so it can be drawn: formation, defensive
  alignment, routes, the players involved and their roles, the pass depth, the catch or landing spot
  and the end spot.
- **Formation**: where the eleven offensive players line up before the snap, chosen to fit the play
  type and the personnel on the field.
- **Route**: the path an eligible receiver runs on a pass play; the targeted receiver's route leads to
  the catch spot.
- **Replay**: watching the last play again, at normal speed or in slow motion, without changing the
  game.

## Measurement _(mandatory)_

- `live_play_replayed` (browser): `speed` is `normal` or `slow`; `play_type`.
- Features counted by `feature_used`: `live.replay`, `live.player_hover` (once per game, the first
  time a player's label opens).
- Dashboard: the engagement dashboard gets a chart of the replays by speed.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: For 100% of the runs and passes shown, the ball ends on the yard line the narration
  gives and the named players are the ones drawn carrying, catching, tackling or intercepting.
- **SC-002**: A seeded game simulated with the new play details has identical results, yards,
  statistics and score to the same game without them.
- **SC-003**: The same play is drawn identically every time it is shown or replayed.
- **SC-004**: A replay starts within half a second of pressing Replay.
- **SC-005**: The live field keeps a smooth animation on a mid-range phone at the fast speed; the
  game's pace between snaps at each speed stays within 10% of today's.

## Assumptions

The owner decided on 2026-11-21: the server decides and sends the play details, decorative ones from a
separate random stream; this issue covers runs and passes (screens, draws, play action, sneaks,
sacks and interceptions included) and leaves kicks to a later issue; the play runs by itself each
snap and a Replay control replays the last play, with slow motion, and no older play. After seeing
the artboards and the animated example (https://claude.ai/artifact/JEhFCnUKQbUsaK7Hn9ziGR) the same
day, the owner approved them and asked for a hover that shows who each player is (FR-013).

- The field stays seen from above, as today. The TV perspective of the reference is RED-76; the Kick
  Cam is RED-80.
- Formations and alignments are a small set per play type and down and distance (for example
  shotgun, singleback and I-form; base and nickel), enough to look varied without a playbook. The
  coach does not choose them.
- Players not involved in the play move plausibly (blocks, coverage, pursuit) but carry no
  statistics; only the players named in the play are labelled.
- Old plays, reopened games and games watched from the bracket have no play details and keep the
  ball-only scene.
- The extra data does not need to be saved with the play beyond the live game's own state, since the
  replay covers only the last play.
- The engine's existing pass side, run side and air yards stay the source of where the ball goes;
  the new details are fitted around them.
