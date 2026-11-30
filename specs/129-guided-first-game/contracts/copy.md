# Contract: every new string

The trail and the Help card are Portuguese; the menu item is English like its neighbours (spec
Clarifications). Source of each string: B is the board on the canvas, S is the spec.

## The trail (`G/lib/guidedGame/guidedGameSteps.ts`, `guidedGameCard.tsx`)

| Step | Title          | Text                                                                                                                               | Source |
| ---- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1    | `O snap`       | `O snap é o começo de cada jogada. Aqui ficam PLAY e PAUSE: pause quando quiser pensar, e a partida segue de onde parou.`          | B      |
| 2    | `A jogada`     | `A comissão técnica do seu time chama cada jogada por você. A jogada que foi a campo aparece nesta legenda, abaixo do campo.`      | B      |
| 3    | `O 4th down`   | `No 4th down do seu time o jogo para e você decide: ir pra cima, punt ou field goal. O down e a distância ficam sempre no placar.` | B      |
| 4    | `A velocidade` | `FAST passa as jogadas mais rápido; DETAILED mostra cada jogada com calma. Toque para trocar quando quiser.`                       | B      |

| Element                  | Text                                 | Source |
| ------------------------ | ------------------------------------ | ------ |
| step's place             | `1 de 4` … `4 de 4`                  | B, S   |
| skip                     | `Pular`                              | B, S   |
| back (steps 2 to 4)      | `Voltar`                             | B, S   |
| next (steps 1 to 3)      | `Próximo`                            | B, S   |
| next on step 4           | `Jogar`                              | B, S   |
| dialog's accessible name | the step's title (`aria-labelledby`) | plan   |

The boards' step texts replace FR-005's draft, which the spec declares final on the boards.

## Help card (`guidedGameReplayCard.tsx`)

| Element     | Text                                                                                              | Source     |
| ----------- | ------------------------------------------------------------------------------------------------- | ---------- |
| title       | `Primeira partida guiada`                                                                         | B, S       |
| description | `Quatro dicas rápidas no começo de um jogo ao vivo: o snap, a jogada, o 4th down e a velocidade.` | S (FR-014) |
| button      | `Rever`                                                                                           | B, S       |
| after Rever | `Pronto. As dicas aparecem no seu próximo jogo ao vivo.`                                          | S (FR-015) |
| on failure  | `Não deu certo. Tente de novo.`                                                                   | S (FR-015) |

The board proposes `Reveja o passo a passo da primeira partida: o snap, a jogada, o 4th down e a
velocidade.` and `A trilha volta na sua próxima partida.`. The plan keeps the spec's lines: "próxima
partida" also covers a game simulated from the Central, which shows no trail, and "trilha" is the
spec's internal word. Listed for the owner in plan.md.

## Account menu

| Element | Text   | Source |
| ------- | ------ | ------ |
| item    | `Help` | B, S   |

## Not player-facing

Feature descriptions (English, as the catalog) and chart names and descriptions (Portuguese, as
the dashboards): `contracts/events.md`.
