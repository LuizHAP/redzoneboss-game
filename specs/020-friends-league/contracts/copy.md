# Contract: copy

Every string of the league screens, in Portuguese (the group screens' language; the career bar's tab
names stay English). The spec's eight messages are verbatim and marked **spec**. The rest is proposed
and final wording follows the artboards (spec FR-040); a string the boards change is edited here in
the same commit. The strings live in `packages/website/lib/leagues/leagueMessages.ts` and
`lib/groups/groupMessages.ts`; a test asserts each against this table.

## Refusals and notices

| Key                         | Text                                                                                  | Source                                                 |
| --------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `already_in_league`         | Você já está em uma liga com amigos. Saia dela para criar ou entrar em outra.         | spec                                                   |
| `club_taken`                | Este clube já tem técnico. Escolha outro.                                             | spec                                                   |
| `not_enough_humans`         | É preciso pelo menos 2 técnicos para começar.                                         | spec                                                   |
| `confirm_ai_plays`          | Seu jogo será jogado pela IA. Marcar como pronto?                                     | spec                                                   |
| `week_closed`               | A semana já fechou.                                                                   | spec                                                   |
| `closed_by_owner`           | Fechada pelo dono.                                                                    | spec (P2 uses it)                                      |
| `live_lost`                 | Conexão ao vivo perdida.                                                              | spec (P2)                                              |
| `season_next_missing`       | A próxima temporada ainda não está disponível nas ligas com amigos.                   | spec                                                   |
| `group_limit`               | Você já está em 3 grupos. Saia de um para criar ou entrar em outro.                   | RED-132                                                |
| `username_not_chosen`       | Escolha seu nome de usuário antes de entrar em uma liga, ele aparece para os membros. | proposed                                               |
| `not_found`                 | Liga não encontrada.                                                                  | proposed (a plain group keeps "Grupo não encontrado.") |
| `not_owner`                 | Só o dono da liga pode fazer isso.                                                    | proposed                                               |
| `not_seated`                | Escolha um clube antes de marcar pronto.                                              | proposed                                               |
| `already_seated`            | Você já tem um clube nesta liga.                                                      | proposed                                               |
| `already_started`           | A liga já começou.                                                                    | proposed                                               |
| `admin_account`             | Contas de administrador não assumem clubes em ligas.                                  | proposed                                               |
| `no_solo_career`            | Você ainda não tem uma carreira própria.                                              | proposed                                               |
| `solo_only`                 | Não disponível em uma liga com amigos.                                                | proposed                                               |
| `human_game_live`           | Jogos entre dois técnicos ainda não podem ser jogados ao vivo.                        | proposed                                               |
| `confirm_ai_plays_vs_human` | O jogo contra outro técnico será jogado pela IA, para os dois. Marcar como pronto?    | proposed (Q3)                                          |
| `invalid_name`              | O nome deve ter de 3 a 30 caracteres.                                                 | RED-132                                                |
| `invalid_time`              | Escolha um horário válido.                                                            | proposed                                               |

## Screens

| Where                      | Text                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Group list action          | Criar liga com amigos                                                                                              |
| Group list badge           | Liga                                                                                                               |
| Create: title              | Criar liga com amigos                                                                                              |
| Create: name label         | Nome da liga                                                                                                       |
| Create: deadline label     | Horário-limite diário                                                                                              |
| Create: deadline help      | A semana fecha nesse horário, no seu fuso, se alguém ainda não estiver pronto. Pelo menos 6 horas depois de abrir. |
| Create: club label         | Seu clube                                                                                                          |
| Create: submit             | Criar liga                                                                                                         |
| Created: heading           | Liga criada                                                                                                        |
| Created: code and link     | Código; Link de convite; Copiar; Copiado                                                                           |
| Lobby: heading             | Sala de espera                                                                                                     |
| Lobby: member without club | sem clube                                                                                                          |
| Lobby: start               | Começar liga                                                                                                       |
| Lobby: start disabled      | Faltam técnicos: é preciso pelo menos 2 com clube.                                                                 |
| Lobby: for a non-owner     | Aguardando o dono começar a liga.                                                                                  |
| Picker: heading            | Escolha seu clube                                                                                                  |
| Picker: taken club         | Técnico: {username}                                                                                                |
| Picker: free clubs note    | Os clubes sem técnico são jogados pela IA.                                                                         |
| Week card: week            | Semana {n}                                                                                                         |
| Week card: countdown       | Fecha em {h} h {m} min; Fecha em {m} min; Fechando a semana…                                                       |
| Week card: ready           | Pronto                                                                                                             |
| Week card: undo            | Desfazer                                                                                                           |
| Week card: waiting         | aguardando                                                                                                         |
| Week card: ready state     | pronto                                                                                                             |
| Week card: out of playoffs | Seu time está fora dos playoffs: você conta como pronto.                                                           |
| Week card: humans          | Técnicos da liga                                                                                                   |
| Recap: all ready           | Todos prontos.                                                                                                     |
| Recap: deadline            | Prazo vencido.                                                                                                     |
| Recap: owner (P2)          | Fechada pelo dono.                                                                                                 |
| Recap: AI played           | A IA jogou por {username}, {username}.                                                                             |
| Complete                   | Campeão: {club}.                                                                                                   |
| World switch               | Liga; Minha carreira                                                                                               |
| World switch, no solo      | Você não tem uma carreira própria. Escolher um time                                                                |
| Invite landing (league)    | Você foi convidado para a liga {name}. Entrar na liga                                                              |
| Not-found                  | Liga não encontrada.                                                                                               |
| Generic failure            | Não foi possível concluir. Tente de novo.                                                                          |

`{username}`, `{club}` and the league's name are rendered as text, never as markup (Edge Cases).
There is no Norwegian or English locale for these screens.
