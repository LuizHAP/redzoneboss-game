# `packages/backend/src/services/playerStatsTracker/playerStatsTracker.ts`

**Tipo:** REFATORAÇÃO · **Status:** 🟡 verificado, falta commit

## Mudança

Remoção de `await` em duas chamadas síncronas do better-sqlite3, dentro de
`batchUpdateStats` (linha 78) e `incrementGamesPlayed` (linha 119).

## Teste

`src/services/playerStatsTracker/` — `playerStatsTracker.test.ts` (31) +
`dbTracking.test.ts` (4, SQLite em memória).

## Resultado

| Versão | Resultado           |
| ------ | ------------------- |
| ANTIGA | ✅ `35 passed (35)` |
| NOVA   | ✅ `35 passed (35)` |

## Cobertura

Cobertura do arquivo: 44,78% stmts — baixa no agregado, **mas as duas linhas
alteradas são exercitadas**: linha 78 → **4 hits**, linha 119 → **4 hits**
(medido em `coverage-final.json`, não pela % do arquivo).

## ⚠️ Inconsistência observada (não corrigida)

A linha 37, em `updateStat`, **manteve** `await db.insert(playerStats).values({...})`
sobre a mesma API síncrona. Não foi alterada nesta leva e não tem cobertura (0 hits),
então ficou de fora do escopo. Registrada em `PENDENCIAS.md`.
