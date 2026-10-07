# Alinhamento de Node + migração para Yarn 4

## Por que Node 24.18.0

| Versão  | Situação em jul/2026      | Veredito                                   |
| ------- | ------------------------- | ------------------------------------------ |
| Node 20 | **fim de vida** abr/2026  | era o que o CI usava — risco de segurança  |
| Node 22 | Maintenance LTS           | funciona, mas não é o mais atual           |
| Node 24 | **Active LTS**            | **escolhido**                              |
| Node 26 | Current (LTS só out/2026) | mais novo, porém Current não serve para CI |

Node 24 é o mais atualizado que ainda é LTS. O `better-sqlite3` 12.11.1 tem prebuild
para ABI 127/137/141/147, então **Node 22, 24, 25 e 26 todos funcionam** — o Node 26
da máquina do dev continua servindo para trabalho local, mesmo com o projeto fixado
em 24.

## Antes → depois

| Item                     | Antes                                 | Depois                      |
| ------------------------ | ------------------------------------- | --------------------------- |
| `.nvmrc`                 | `18`                                  | `24.18.0`                   |
| engines (4 package.json) | só no root, `>=20.11.0`               | iguais nos 4, `>=24.18.0`   |
| CI `node-version`        | `20` fixo em 3 jobs                   | `node-version-file: .nvmrc` |
| Gerenciador              | npm (+ yarn.lock órfão)               | Yarn 4.17.1 via Corepack    |
| Lockfiles                | `package-lock.json` **e** `yarn.lock` | só `yarn.lock` (Berry v10)  |
| better-sqlite3           | ^11.6.0                               | ^12.11.1                    |
| vitest                   | ^2.1.0                                | ^3.2.4                      |
| vite no node_modules     | **3 cópias** (5.4.21 + 2× 6.4.1)      | **1** (6.4.3)               |

`node-version-file: .nvmrc` no CI faz do `.nvmrc` a fonte única — não dá mais para
o CI e o dev divergirem sem alguém notar.

## Encadeamento que forçou as outras subidas

Não é possível escolher a versão do Node isoladamente:

```
Node 24 (ABI 137)
  └─ exige better-sqlite3 >= 12    (o 11.10.0 não tem prebuild p/ ABI 137
                                    e não compila no Node 26)
       └─ better-sqlite3 12 cobre Electron ABI >= 121 (Electron 29+)
            └─ ⚠️ este projeto está no Electron 28 (ABI 118) — ver Pendências
```

## O cast `as any` no vite.config.ts era sintoma, não causa

O trabalho anterior de ESLint trocou `as any` por `as PluginOption` no
`vite.config.ts`. Depois do dedup dos lockfiles isso passou a **não compilar**, e o
erro real apareceu:

```
Type '.../node_modules/vite/...'.Plugin<any> is not assignable to
type '.../node_modules/@vitejs/plugin-react/node_modules/vite/...'.Plugin<any>
```

Havia **três cópias do vite** na árvore: a 5.4.21 vinha do `vitest` 2 (que só suporta
vite 5), e o frontend declarava `vite: ^6.0.5`. Duas majors conviviam, e o cast
existia só para calar essa incompatibilidade.

Corrigido na raiz: `vitest` → 3.2.4 (aceita vite 6), `resolutions.vite` fixando a
major, e `yarn install` colapsando tudo numa cópia. **O cast foi removido** — o
`plugins` agora normaliza `Plugin | Plugin[]` no valor, sem asserção de tipo.

## Cuidados específicos do Yarn 4 registrados

- **`nodeLinker: node-modules`** — PnP não serve: o Electron e o `better-sqlite3`
  precisam de `node_modules` real no disco, e o `electron-builder` empacota dele.
- **`enableScripts: true`** — sem isso o `better-sqlite3` não baixa/compila o `.node`
  e todo teste de banco falha.
- **`foreach --all --exclude redzone-boss`** — no npm, `--workspaces` já excluía o
  root; no Yarn o `--all` **inclui** o root, e como o script `test` do root faz o
  fan-out, sem o `--exclude` ele recursaria infinitamente.
- **`--topological-dev` no build/typecheck** — o npm ordenava por dependência
  implicitamente; no Yarn é explícito, e sem isso `shared` pode compilar depois de
  quem depende dele.
- **`.yarnrc.yml` reescrito pelo Yarn** — o install gravou
  `approvedGitRepositories: "**"` e `npmMinimalAgeGate: 0`. **Ambos foram removidos**:
  não há dependência git no projeto, e `npmMinimalAgeGate: 0` desliga a proteção do
  Yarn contra versões recém-publicadas (vetor de supply chain). `yarn install
--immutable` passa sem eles.

## Validação

Tudo no Node 24.18.0 + Yarn 4.17.1:

| Verificação                | Resultado                         |
| -------------------------- | --------------------------------- |
| `yarn install --immutable` | ✅ (é o comando do CI)            |
| `yarn test`                | ✅ 140 arquivos / **1778 testes** |
| `yarn typecheck`           | ✅ 0 erros                        |
| `yarn build`               | ✅                                |
| `yarn lint`                | ✅ (`--max-warnings 0`)           |
| `yarn prettier --check .`  | ✅                                |

### Flake corrigido no caminho

`matchEngine.test.ts` tem dois testes de estresse que rodam 3000 simulações completas
cada. Levam ~3s isolados, contra o timeout padrão de 5s do Vitest — na suíte cheia
estouravam por tempo, não por comportamento. Passaram a ter timeout explícito de 30s.

## Pendência que isto expôs: Electron 28

O `better-sqlite3` 12.x publica prebuild a partir do **Electron ABI 121 (Electron 29)**.
Este projeto está no **Electron 28 (ABI 118)**, então o `electron-builder`
(`npmRebuild` ligado por padrão) teria que **compilar do zero** contra os headers do
Electron 28 ao empacotar o app desktop.

**Isto não foi testado** — validar exigiria um `electron-builder` completo. Some-se
que o Electron 28 é de dez/2023 e a atual é a 43: são ~15 majors de correções de
segurança do Chromium sem aplicar, num app que roda conteúdo web.

Tratar como problema próprio: subir o Electron.
