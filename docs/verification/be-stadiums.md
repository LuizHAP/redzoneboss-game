# `packages/backend/src/routes/stadiums.ts`

**Tipo:** CORREÇÃO DE BUG · **Status:** 🟡 verificado, falta commit

## Mudança

```diff
+import { asyncHandler } from '@/middleware/asyncHandler';
-stadiumsRouter.get('/', getAllStadiums);
+stadiumsRouter.get('/', asyncHandler(getAllStadiums));
-stadiumsRouter.get('/:id', getStadiumById);
+stadiumsRouter.get('/:id', asyncHandler(getStadiumById));
```

Era o único router do backend sem `asyncHandler`. Encontrado pela regra
`@typescript-eslint/no-misused-promises` depois que ela voltou a funcionar.

## Bug real

Um controller `async` que rejeita nunca chega ao error middleware do Express:
a Promise rejeitada some e **a requisição fica pendurada até o timeout do cliente**
em vez de responder 500.

## Teste

`src/routes/stadiums.test.ts` (novo, 80 linhas) — sobe o router com controllers
mockados que rejeitam e afirma que o error middleware recebe o erro.

## Resultado

| Versão | Resultado                                               |
| ------ | ------------------------------------------------------- |
| ANTIGA | ❌ `Tests 2 failed \| 1 passed (3)` — **timeout de 5s** |
| NOVA   | ✅ `Tests 3 passed (3)`                                 |

O modo de falha na versão antiga é exatamente o sintoma real: a requisição pendura
(5005ms / 5002ms) em vez de responder. Não é um erro de asserção genérico.

## Cobertura

`stadiums.ts` — **100%** stmts / 100% branch / 100% funcs / 100% lines.
