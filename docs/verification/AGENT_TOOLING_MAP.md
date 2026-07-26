# Mapa do tooling de agente neste repo

Inventário para decidir o que fica no `endzone-simulator` e o que vira um projeto
open source separado. **Nada foi movido nem apagado** — este documento é só o mapa.

## Primeiro: não existe "claude craft" aqui

Procurei `claude.craft`, `claudecraft` e `world.of.claude` em todo o repo (fora
`node_modules` e `.git`): **zero ocorrências**. O que estava instalado eram skills do
**`mattpocock/skills`**, registrados em `skills-lock.json` com hash de cada arquivo
de origem.

Se a ideia era partir do "world of claude craft", ele não chegou neste repo — o que
existia era outra coleção de skills.

> **Atualização:** os skills de terceiros foram **removidos do disco pelo autor** e
> nunca chegaram a ser commitados. `.agents/` (que restou só como diretórios vazios) e
> `skills-lock.json` não existem mais; `.claude/skills/` ficou apenas com o
> `validate.md`, que é nosso e rastreado. O "Problema 3" abaixo está resolvido, e o
> inventário reflete o estado atual.

## Inventário

| Item                            | Tam. | Git                             | Classificação          |
| ------------------------------- | ---- | ------------------------------- | ---------------------- |
| `.planning/`                    | 3.6M | 149 rastreados                  | **Específico do jogo** |
| ~~`.agents/skills/`~~           | —    | removido do disco               | ~~Terceiros~~          |
| ~~`.claude/skills/*`~~ symlinks | —    | removidos do disco              | ~~Terceiros~~          |
| ~~`skills-lock.json`~~          | —    | removido do disco               | ~~Terceiros~~          |
| `.claude/settings.json`         | —    | rastreado                       | Reutilizável           |
| `.claude/skills/validate.md`    | 1.7K | rastreado                       | Reutilizável           |
| `.ai/todo.md`, `.ai/lessons.md` | 8K   | 2 rastreados                    | **Específico do jogo** |
| `.automaker/categories.json`    | 4K   | rastreado                       | **Lixo** (`[]` vazio)  |
| `CLAUDE.md`                     | 8K   | rastreado                       | **Específico do jogo** |
| `AGENTS.md`                     | 8K   | rastreado                       | Misto — ver conflito   |
| `.cursorrules`                  | 12K  | rastreado                       | Misto — ver conflito   |
| `.claude_settings.json`         | 4K   | rastreado **e** no `.gitignore` | **Contraditório**      |

## Problema 1 — três arquivos de instrução dizendo a mesma coisa

`CLAUDE.md` (163 linhas), `AGENTS.md` (232) e `.cursorrules` (237) cobrem os mesmos
assuntos, cada um com sua redação:

| Assunto                | CLAUDE.md | AGENTS.md | .cursorrules |
| ---------------------- | --------- | --------- | ------------ |
| Visão geral do projeto | ✔         | ✔         | ✔            |
| Comandos essenciais    | ✔         | ✔         | —            |
| Convenções de import   | —         | ✔         | ✔            |
| Estrutura de arquivos  | ✔         | ✔         | ✔            |
| Nomenclatura           | ✔         | ✔         | ✔            |
| SOLID                  | ✔         | ✔         | ✔            |
| Padrões de teste       | ✔         | ✔         | ✔            |
| Estrutura do monorepo  | ✔         | ✔         | ✔            |
| Commits                | —         | ✔         | ✔            |
| Referências de docs    | ✔         | ✔         | ✔            |

São **três fontes de verdade para as mesmas regras**. Duas evidências concretas de
que isso já derivou:

1. Os três traziam comandos `npm` — que **pararam de funcionar** com a migração para
   Yarn. Foram corrigidos agora, nos três, à mão.
2. `CLAUDE.md` dizia "Monorepo Structure (npm workspaces)" — factualmente errado
   depois da migração.

**Recomendação:** uma fonte só (`AGENTS.md`, que é o padrão emergente e agnóstico de
ferramenta) e os outros dois viram ponteiros de 3 linhas para ela. Enquanto forem
três cópias, toda mudança de convenção precisa ser feita em triplicata e vai
divergir de novo.

## Problema 2 — `.planning/` é histórico, não padrão

3.6M e 149 arquivos, sendo 124 em `phases/`. O conteúdo é específico deste jogo:

> `.planning/PROJECT.md`: "Refactoring of the Endzone Simulator codebase (NFL football
> manager simulation game)... files 10-17x over size limits"

Ou seja: **o valor reutilizável não está nesses arquivos, está na estrutura/workflow
que os gerou** (o fluxo GSD: PROJECT → REQUIREMENTS → ROADMAP → phases com
PLAN/SUMMARY/VERIFICATION). Extrair `.planning/` para o repo open source levaria o
histórico de refactor de um jogo de futebol americano junto.

O que é reutilizável é o **conjunto de templates vazios** + o `config.json`.

Também por isso **não reescrevi os `npm` de `.planning/phases/**`** (207 ocorrências):
são registro do que foi executado na época. Trocar por `yarn` falsearia o histórico.

## Problema 3 — skills de terceiros — RESOLVIDO por remoção

`.agents/skills/` (66 arquivos), os 22 symlinks em `.claude/skills/` e o
`skills-lock.json` estavam **todos untracked** — num limbo: quem clonasse não os
recebia, e quem os tinha via 89 arquivos permanentemente sujos no `git status`.

Nenhum deles vinha com licença, o que pesava contra commitá-los num repo destinado a
ser aberto. **O autor optou por removê-los do disco**, e nada foi versionado.

`.agents` e `.claude/skills` seguem no `.prettierignore` de propósito: eram 47 dos 47
avisos do `prettier --check`, e a entrada evita o mesmo problema caso alguém
reinstale os skills no futuro.

## Problema 4 — coisas pequenas e objetivas

- **`.automaker/categories.json` contém `[]`.** Único arquivo rastreado da pasta.
  Diretório morto.
- **`.claude_settings.json` está rastreado E listado no `.gitignore`** (linha 76). O
  `.gitignore` não afeta arquivo já rastreado, então a intenção de ignorá-lo nunca
  valeu. Decidir: ou `git rm --cached`, ou tirar do `.gitignore`.
- **`.claude/settings.json` vs `.claude_settings.json`** — dois arquivos de
  configuração com nomes quase iguais. Provável duplicata; confirmar qual é lido.

## Ordem sugerida

Da maior relação valor/risco para a menor:

1. **Unificar os três arquivos de instrução** — é o que causa dano ativo (já
   divergiram duas vezes). Baixo risco, alto retorno.
2. ~~**Decidir os skills de terceiros**~~ — feito: removidos do disco pelo autor,
   nunca versionados.
3. **Limpar `.automaker/` e o conflito do `.claude_settings.json`** — minutos.
4. **Extrair o padrão open source** — só depois de (1), porque o que se extrai é
   justamente a fonte única de convenções, e não faz sentido extrair três cópias
   divergentes.

O passo 4 é o único que precisa de decisão sua sobre escopo: o que vai para o repo
novo são os **templates + workflow + convenções**, não o `.planning/` deste jogo.
