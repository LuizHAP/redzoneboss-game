# Pendências encontradas durante a verificação

Coisas reais descobertas no caminho, **fora do escopo** desta leva de commits.

## 1. ~~`better-sqlite3` não compila no Node 26~~ — RESOLVIDO

O binário era ABI 127 (Node 22) e o `better-sqlite3` 11.10.0 não compilava no Node 26.
As versões de Node também divergiam entre si (`.nvmrc` 18, engines >=20.11, CI 20,
sistema 26) e **o Node 20 do CI já estava fim de vida** desde abril/2026.

Resolvido: `better-sqlite3` → 12.11.1 (prebuild para Node 22/24/25/26), Node fixado
em **24.18.0** (Active LTS) no `.nvmrc`, CI lendo `node-version-file: .nvmrc`, e
engines iguais nos quatro `package.json`. Ver
[NODE_YARN_ALIGNMENT.md](NODE_YARN_ALIGNMENT.md).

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
