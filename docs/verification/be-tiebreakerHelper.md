# `packages/backend/src/domains/standings/tiebreakerHelper.ts`

**Tipo:** REFATORAÇÃO (tipo) · **Status:** 🟡 verificado, falta commit

## Mudança

```diff
+import type { Game } from '@/db/schema/games';
-  findHeadToHeadGames: (...) => Promise<any[]>
+  findHeadToHeadGames: (...) => Promise<Game[]>
```

Eliminação de `no-explicit-any`. Só o tipo muda; nenhum valor em runtime.

## Teste

`src/domains/standings/tiebreakerHelper.test.ts` (novo, 227 linhas) — 11 testes
cobrindo o desempate head-to-head.

## Resultado

| Versão | Resultado           |
| ------ | ------------------- |
| ANTIGA | ✅ `11 passed (11)` |
| NOVA   | ✅ `11 passed (11)` |

## Cobertura

`tiebreakerHelper.ts` — **100%** stmts / 97,14% branch / 100% funcs / 100% lines
(linha 83 é o único branch não exercitado).
