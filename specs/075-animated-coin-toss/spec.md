# Feature Specification: The Coin Toss on the Field, With Both Teams' Coin

**Linear**: RED-75 (https://linear.app/redzonegame/issue/RED-75/cara-ou-coroa-animado-no-campo-com-a-moeda-dos-dois-times)

**Feature Branch**: `lpansarini/red-75-cara-ou-coroa-animado-no-campo-com-a-moeda-dos-dois-times`

**Created**: 2026-10-22

**Status**: Draft

**Input**: User description: "Linear RED-75, started on 2026-10-22 with the owner's decision that the
toss is fully automatic: no one calls the coin, the winner defers, and the kickoff and the game
start by themselves."

## Original Issue

**RED-75: Cara ou coroa animado no campo, com a moeda dos dois times**

Team RedzoneGame · project Modo Carreira · no milestone · label Improvement · priority Medium ·
created 2026-10-15 · updated 2026-10-22 with the owner's decision · no comments.

> ## Contexto
>
> Hoje o cara ou coroa do jogo ao vivo é uma janela (`coinTossModal`) com os botões HEADS e TAILS,
> fora do campo.
>
> Referência: vídeo da RotoBot ([post no X](https://x.com/rotobot_ai/status/2110512433282625965)).
> O dono quer isso já no lançamento.
>
> - Uma moeda grande aparece no meio do campo, com o logo de um time em cada face.
> - Ela gira no ar: a moeda achata e projeta uma sombra no gramado.
> - Ela cai mostrando o time que ganhou, com a legenda "The coin is in the air".
> - Logo depois vem o arco do kickoff (RED-74).
>
> ## Pronto quando
>
> - A moeda aparece no campo com o logo (ou a sigla) de cada time, uma em cada face.
> - Tudo automático, sem cliques (decisão do dono, 2026-10-22): ninguém escolhe cara ou coroa. O
>   vencedor faz o que a NFL costuma fazer, deixa para o segundo tempo, e o outro time recebe o
>   kickoff. Somem a janela do cara ou coroa e os botões "Continue to Kickoff" e "Start Game".
> - A moeda gira e cai no resultado sorteado pelo servidor, e o resultado aparece na tela.
> - Com "reduzir movimento" ligado no sistema, a moeda mostra o resultado sem girar.
> - Depois do sorteio, o kickoff e o jogo começam sozinhos.
> - Teste do resultado mostrado, de quem recebe o kickoff e do jogo começando sem clique.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The game opens with the coin toss on the field and starts by itself (Priority: P1)

A player opens a game that has not kicked off. The field shows a big coin with one team's mark on
each face. The coin spins in the air over its shadow, with the caption "The coin is in the air",
and lands on the winner's face. The screen says who won and that they defer, and who receives.
Then the opening kickoff is replayed on the field and the plays follow, without a single click.

**Why this priority**: It is how every game starts; a modal with buttons is the first thing a new
player sees today, and the owner wants the broadcast feel from the first second.

**Independent Test**: Open a fresh game and wait: the coin lands on a team, that team defers, the
other team receives the kickoff, and the first snap is asked for, with no click.

**Acceptance Scenarios**:

1. **Given** a game that has not kicked off, **When** its page opens, **Then** the field shows the
   coin with the home team's mark on one face and the away team's on the other, spinning, with
   "The coin is in the air".
2. **Given** the coin lands on a team, **When** the result shows, **Then** it names the winner,
   says the winner defers, and names the other team as the one that receives.
3. **Given** the toss is over, **When** a moment passes, **Then** the server's opening kickoff goes
   to the team that receives, its arc replays on the field, and the game plays on, all without a
   click.
4. **Given** a team has no logo, **When** its face shows, **Then** it shows the team's
   abbreviation on its colors.

---

### User Story 2 - Reduced motion shows the result without the spin (Priority: P2)

A player with "reduce motion" turned on in the system sees the coin already on the winner's face,
with the result, and the game starts as for everyone else.

**Why this priority**: Accessibility; the field replay already honours the setting.

**Independent Test**: With reduced motion on, open a fresh game: no spin, the result is on screen
from the start, and the kickoff follows.

**Acceptance Scenarios**:

1. **Given** reduced motion is on, **When** the toss shows, **Then** the coin does not spin and the
   result is shown at once.

### Edge Cases

- A game reopened after its kickoff (the page reloaded mid-game) goes on where it was: no toss.
- A game opened after it ended shows its final, no toss.
- A spectator (no team of their own) sees the same toss.
- If the server's kickoff fails, the game still starts from the local kickoff, as today.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: A game that has not kicked off MUST open on the coin toss, drawn on the field, with
  one team's logo (or abbreviation on its colors) on each face.
- **FR-002**: The toss MUST be drawn without the player: no call, no decision, no button.
- **FR-003**: The coin MUST spin over its shadow with the caption "The coin is in the air" and land
  on the winner's face.
- **FR-004**: The winner MUST defer and the other team MUST receive the opening kickoff.
- **FR-005**: After the result shows, the kickoff and then the plays MUST start by themselves.
- **FR-006**: With reduced motion on, the coin MUST NOT spin; the result shows at once.
- **FR-007**: The coin toss window and the "Continue to Kickoff" and "Start Game" buttons MUST be
  gone.
- **FR-008**: A reopened or finished game MUST NOT show the toss.
- **FR-009**: Each behaviour MUST be covered by a test that fails without it.

### Key Entities

- **Coin toss result**: the winner, its decision (defer), and which team receives and kicks.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: From a fresh game page to the first snap, 0 clicks.
- **SC-002**: The toss, from the page showing to the kickoff being asked for, takes at most 4.5
  seconds with motion, and at most 2.5 seconds with reduced motion.
- **SC-003**: In 100% of tosses the team named as receiving is the team the kickoff goes to.

## Assumptions

- **Where the toss is drawn**: on the client, as today (`coinTossModal` drew it with
  `Math.random`, and the server's kickoff takes the receiving side from the client). The issue says
  "sorteado pelo servidor"; moving the draw to the server would mean a new action or a change to the
  kickoff's contract for no visible gain, since the result now has no player choice to cheat on.
  The draw stays on the client and is shown as drawn.
- The NFL winner usually defers (since 2008); the owner chose "the winner defers" for every toss.
- The opening kickoff keeps its RED-74 replay on the field; the kickoff window ("Opening Kickoff"
  with "Start Game") goes away with the toss window.
