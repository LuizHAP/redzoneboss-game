# `packages/backend/src/repositories/game/drizzleGameRepository.ts`

**Tipo:** REFATORAÇÃO · **Status:** 🟡 verificado, falta commit

## Mudança

```diff
-      await this.db.insert(games).values(game).run();
+      this.db.insert(games).values(game).run();
-    return this.db.transaction((tx) => callback(tx as any));
+    return this.db.transaction((tx) => callback(tx));
```

`await-thenable` (better-sqlite3 `.run()` é síncrono) + remoção de um `as any`.

## Teste

`src/repositories/game/game.test.ts` — o próprio arquivo ganhou um bloco
`describe('createMany')` novo, justamente porque `createMany` é quem dirige o
`.run()` síncrono que perdeu o `await`.

## Resultado

| Versão | Resultado           |
| ------ | ------------------- |
| ANTIGA | ✅ `15 passed (15)` |
| NOVA   | ✅ `15 passed (15)` |

Os testes novos de `createMany` passam também contra a versão antiga → a remoção
do `await` é inerte.

## Cobertura

`drizzleGameRepository.ts` — 76,81% stmts / 91,66% branch / 88,88% funcs.
Não coberto: linhas 34-35 e 81-94, que não foram tocadas por esta mudança.
