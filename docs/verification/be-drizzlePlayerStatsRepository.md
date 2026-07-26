# `packages/backend/src/repositories/stats/drizzlePlayerStatsRepository.ts`

**Tipo:** REFATORAÇÃO (tipo) · **Status:** 🟡 verificado, falta commit

## Mudança

```diff
+import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';
-    const statColumnMap: Record<string, any> = {
+    const statColumnMap: Record<string, SQLiteColumn> = {
```

Eliminação de `no-explicit-any`. Só o tipo muda.

## Teste

`src/repositories/stats/drizzlePlayerStatsRepository.test.ts` — 21 testes.

## Resultado

| Versão | Resultado           |
| ------ | ------------------- |
| ANTIGA | ✅ `21 passed (21)` |
| NOVA   | ✅ `21 passed (21)` |

## Cobertura

**100%** stmts / 100% branch / 100% funcs / 100% lines.
