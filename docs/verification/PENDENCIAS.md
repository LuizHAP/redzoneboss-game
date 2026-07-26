# Pendências encontradas durante a verificação

Coisas reais descobertas no caminho, **fora do escopo** desta leva de commits.

## 1. `better-sqlite3` não compila no Node 26

O binário nativo em `node_modules` foi compilado para ABI 127 (Node 22). O Node do
sistema é o 26 (ABI 147), e `npm rebuild better-sqlite3` **falha ao compilar**
(better-sqlite3 11.10.0 não suporta Node 26).

Sintoma quando o binário está errado: 14 arquivos de teste do backend falham com
`NODE_MODULE_VERSION 127 ... requires 147` — parece bug de código, mas é ambiente.

Além disso as versões de Node divergem entre si:

| Fonte                      | Versão      |
| -------------------------- | ----------- |
| `.nvmrc`                   | `18`        |
| `package.json` engines     | `>=20.11.0` |
| `.github/workflows/ci.yml` | `20`        |
| Node do sistema            | `26.3.0`    |

**Sugestão:** alinhar `.nvmrc` com o CI (`20`) e documentar no README.

## 2. `await` síncrono remanescente em `playerStatsTracker.ts:37`

`updateStat` ainda faz `await db.insert(playerStats).values({...})` sobre a API
síncrona do better-sqlite3 — mesmo padrão que foi removido nas linhas 78 e 119.
Ficou de fora porque não tem cobertura de teste (0 hits).

Para limpar: escrever teste para `updateStat` primeiro, depois remover o `await`.

## 3. Cobertura de rotas do frontend

Estas páginas não tinham nenhum teste antes desta leva:

`routes/dashboard.tsx`, `routes/franchise.tsx`, `routes/profile.tsx`,
`routes/roster.tsx`, `routes/schedule.tsx`, `routes/standings.tsx`, `electron/main.ts`

## 4. Fase 2 do burn-down do ESLint

`eslint-legacy-debt.json` ainda dispensa 117 arquivos em
`@typescript-eslint/strict-boolean-expressions` (823 ocorrências) e os grupos de
`react-hooks`. Plano completo em `.ai/todo.md`.
