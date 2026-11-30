# Contract: copy

Every player-facing string is Portuguese (spec Assumptions: the group screens follow the issue,
while the career bar and the Central around them are English). "Source" says where the wording
comes from: **spec** is FR-023 word for word, **board** is `GruposScreen.dc.html` or a board's
note, **proposed** is written here because neither has it (the owner confirms or changes it; each
is one string). The refusals live in `packages/website/lib/groups/groupMessages.ts`; the rest in the
component that shows them. A test (`groupMessages.test.ts`) asserts the refusals verbatim.

## Refusals and results (`groupMessages.ts`)

| Key                   | Text                                                                                                                                                                                   | Source                                                        |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `wrong_code`          | Código não encontrado. Confira com quem te convidou.                                                                                                                                   | spec                                                          |
| `group_full`          | Este grupo está cheio (20 de 20).                                                                                                                                                      | spec                                                          |
| `locked`              | Muitas tentativas. Tente de novo em N minutos. (`N` = minutes left, at least 1; for 1 the text is "em 1 minuto", **proposed**, since the spec's "em N minutos" would read "1 minutos") | spec, proposed singular                                       |
| `group_limit`         | Você já está em 3 grupos. Saia de um para criar ou entrar em outro.                                                                                                                    | spec                                                          |
| `already_member`      | Você já está neste grupo.                                                                                                                                                              | spec                                                          |
| `username_not_chosen` | Escolha seu nome de usuário antes de entrar em um grupo, ele aparece para os membros.                                                                                                  | spec                                                          |
| `rotated`             | Código trocado. O código antigo não vale mais.                                                                                                                                         | spec                                                          |
| `not_found`           | Grupo não encontrado.                                                                                                                                                                  | spec                                                          |
| `invalid_name`        | O nome deve ter de 3 a 30 caracteres.                                                                                                                                                  | proposed (the board's helper line is "De 3 a 30 caracteres.") |
| `not_owner`           | Só o dono do grupo pode fazer isso.                                                                                                                                                    | proposed                                                      |
| `is_owner`            | O dono sai do grupo pelo botão Sair do grupo.                                                                                                                                          | proposed                                                      |
| `failed`              | Não foi possível concluir. Tente de novo.                                                                                                                                              | proposed                                                      |

## List (`/play/groups`)

| Text                                                                            | Source      |
| ------------------------------------------------------------------------------- | ----------- |
| Grupos (title and the career tab)                                               | board       |
| Compare seus pontos com amigos. Cada um joga na sua carreira. **N de 3 grupos** | board       |
| Criar grupo / Entrar com código                                                 | board       |
| Seus grupos (section label)                                                     | board       |
| `<name>` + pill "Dono" + "`N` membros · você é o `P`º da semana" + "Abrir →"    | board       |
| "`N` membros" alone when the viewer has no place (an admin); "1 membro" for one | proposed    |
| Você ainda não está em nenhum grupo.                                            | spec, board |
| Carregando grupos... (loading)                                                  | proposed    |
| Não foi possível carregar os grupos. / Tentar de novo (error)                   | proposed    |

## Create (`/play/groups/new`)

| Text                                                                                    | Source |
| --------------------------------------------------------------------------------------- | ------ |
| ← Grupos / Criar grupo / 1. Nome / Nome do grupo                                        | board  |
| De 3 a 30 caracteres. Os membros veem o nome do grupo.                                  | board  |
| Seu nome de usuário **`<username>`** aparece para os membros. Seu e-mail nunca aparece. | board  |
| 2. Resultado / Código do grupo / Link do convite / Copiar / Copiado                     | board  |
| Quem tiver o código entra no grupo. Máximo de 20 pessoas.                               | board  |
| Abrir o grupo                                                                           | board  |

## Join (`/play/groups/join`) and the errors board

| Text                                                                                            | Source |
| ----------------------------------------------------------------------------------------------- | ------ |
| Entrar com código / Código do grupo / Entrar no grupo                                           | board  |
| 8 caracteres. Maiúsculas e minúsculas valem igual.                                              | board  |
| Ao entrar, seu nome de usuário e seus pontos aparecem para os membros do grupo.                 | board  |
| Ver meus grupos / Abrir o grupo / Escolher nome de usuário / Voltar para Grupos (error actions) | board  |

## Group (`/play/groups/<id>`)

| Text                                                                                                                                                                             | Source                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Semana / Melhor temporada / Carreira (tabs, `nav` label "Ranking do grupo")                                                                                                      | spec, board                                         |
| `N` de 20 membros · dono: `<username>` / `N` de 20 membros · você é o dono                                                                                                       | board                                               |
| Pontos desta semana, de segunda 00:00 UTC até agora. Todos os membros aparecem, com 0 ponto quando ainda não jogaram. Recomeça em N dias. ("Recomeça em 1 dia." on the last day) | board (week note), countdown sentence owner-decided |
| Melhor temporada de cada membro. Todos os membros aparecem, com 0 ponto quando ainda não jogaram.                                                                                | proposed (season note)                              |
| Todos os jogos de cada membro, em todas as temporadas. Todos os membros aparecem, com 0 ponto quando ainda não jogaram.                                                          | proposed (career note)                              |
| Membros do grupo (table caption) / Pos / Var. / Técnico / Pontos / Ações                                                                                                         | board                                               |
| Dono (pill) / Sem carreira ainda (a member with no team)                                                                                                                         | board                                               |
| Convite / Código / Link do convite / Copiar / Copiado                                                                                                                            | board                                               |
| Sair do grupo                                                                                                                                                                    | spec, board                                         |
| Sair do grupo? Você sai das três abas do ranking agora e mantém seus pontos e sua conta. Pode entrar de novo com o código, se houver vaga. / Cancelar / Sair                     | proposed (confirmation)                             |
| Se o dono sair, quem entrou primeiro vira o dono. (line added to the owner's leave confirmation)                                                                                 | proposed                                            |

## Owner (`/play/groups/<id>`)

| Text                                                                                                                                                                       | Source      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Remover (row button)                                                                                                                                                       | board       |
| Remover `<username>` do grupo? / Ele sai das três abas do ranking agora e perde o acesso ao código. Pode entrar de novo com o código, se houver vaga. / Cancelar / Remover | board       |
| Trocar código                                                                                                                                                              | board       |
| Trocar o código do grupo? / O código e o link atuais param de funcionar na hora. Os membros continuam no grupo. / Cancelar / Trocar código                                 | board       |
| Código trocado. O código antigo não vale mais. Novo código: `<code>`                                                                                                       | spec, board |

The board's removal text says "Ele" for any member; the build keeps it as drawn (the confirmation
does not know a pronoun).

## Invite landing (`/group/<code>`)

| Text                                                                                                                                                                               | Source   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Você foi convidado para um grupo no Redzone Boss. / Entre ou crie sua conta para continuar. Depois você volta para entrar no grupo com este mesmo código. / Entrar / Criar conta   | board    |
| Você foi convidado para o grupo / `<name>` / `N` de 20 membros. Ao entrar, seu nome de usuário **`<username>`** e seus pontos aparecem para o grupo. / Entrar no grupo / Agora não | board    |
| Convite para um grupo · Redzone Boss (page title)                                                                                                                                  | proposed |

## Loading and empty states

The ranking's own empty state cannot happen: a group has at least one member, and every member is
listed. A member with no career shows "Sem carreira ainda" and 0 points.
