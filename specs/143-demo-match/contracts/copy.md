# Contract: copy

Every new string, in Portuguese (FR-016). The live screen's own text stays in English and is not
changed. No English version exists (spec Assumptions). The text is a draft until the artboards fix
it (spec Design source); a change then is a change to this file and to the build.

## The page

| Where                   | Text                                                                                    |
| ----------------------- | --------------------------------------------------------------------------------------- |
| `metadata.title`        | Demo · Redzone Boss                                                                     |
| `metadata.description`  | Jogue um quarto de futebol americano contra a IA, direto no navegador, sem criar conta. |
| `openGraph.title`       | Jogue a demo do Redzone Boss                                                            |
| `openGraph.description` | Um quarto, cinco minutos, sem cadastro. Você chama as quartas descidas.                 |
| Header                  | the wordmark only                                                                       |
| `DemoBanner` label      | Demo · 1 quarto contra a IA                                                             |
| `DemoBanner` note       | Nada é salvo. Ao recarregar a página, começa uma nova demo.                             |
| While starting          | Preparando a demo...                                                                    |

## The end

| Where            | Text                                                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Invite title     | Fim do 1º quarto                                                                                                                    |
| Invite text      | Gostou? Crie sua conta para continuar: você assume um time, joga a temporada inteira e a primeira partida vem com um passo a passo. |
| Sign-up button   | Criar conta para continuar                                                                                                          |
| Secondary button | Jogar de novo                                                                                                                       |

## Refusals (`G/server/demo/demoMessages.ts`)

| Constant              | Text                                                                           |
| --------------------- | ------------------------------------------------------------------------------ |
| `DEMO_CLOSED`         | A demo está fechada no momento. Volte mais tarde                               |
| `DEMO_TOO_MANY`       | Muitas demos começaram deste endereço. Tente de novo mais tarde                |
| `DEMO_TOO_MANY_SNAPS` | Esta conexão usou todas as jogadas da demo por agora. Tente de novo mais tarde |
| `DEMO_CAP`            | Esta demo chegou ao limite de jogadas. Crie sua conta para continuar jogando   |
| `DEMO_INVALID`        | Não foi possível continuar esta demo. Comece uma nova                          |

The refusals carry no final period: `PlayErrorBanner` writes `{message}. The game is paused.` after
them. `DemoNotice` shows the message with its own period and the button "Tentar de novo".

## Not translated here

"Game Paused", "Make your decision", "FINAL", "Game Final", the banner's "The next play could not be
run" and "Try again", and every other string of the live screen (RED-145 covers the ESC menu).

## The admin's flags list (`W/admin/lib/flagLabels.ts`, key `demo`)

| Field                 | Text                                                                                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`               | Demo aberta                                                                                                                                                                   |
| `description`         | Ligada, qualquer pessoa joga um quarto da demo em /demo, sem conta. Desligada, só admins abrem a página; os outros veem a página não encontrada. Não depende da flag do jogo. |
| `confirmOff.question` | Desligar a demo? Quem estiver jogando vê a mensagem de demo fechada na próxima jogada.                                                                                        |
| `confirmOff.action`   | Desligar a demo                                                                                                                                                               |
