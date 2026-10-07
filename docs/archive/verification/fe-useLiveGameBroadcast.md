# `packages/frontend/src/hooks/useLiveGameBroadcast/useLiveGameBroadcast.ts`

**Tipo:** CORREÇÃO DE CONTRATO · **Status:** ✅ verificado e commitado

## Mudança

```diff
-    initializeGame: game.initializeGame,
+    // useGameLifecycle declara essa prop como void; game.initializeGame é async.
+    initializeGame: (gameId, homeTeam, awayTeam, userTeamId) => {
+      void game.initializeGame(gameId, homeTeam, awayTeam, userTeamId);
+    },
-    navigate({ to: '/dashboard' });
+    void navigate({ to: '/dashboard' });
```

## Problema

`useGameLifecycle` tipa `initializeGame` como retornando `void`, mas
`game.initializeGame` é `async`. A Promise era devolvida para um slot `void`
e descartada silenciosamente — ninguém podia observar falha nem conclusão.

## Teste

`src/hooks/useLiveGameBroadcast/useLiveGameBroadcast.test.ts` (novo, 209 linhas)
— 9 testes.

## Resultado

| Versão | Resultado                                                                   |
| ------ | --------------------------------------------------------------------------- |
| ANTIGA | ❌ `Tests 1 failed \| 8 passed (9)` — `expected Promise{…} to be undefined` |
| NOVA   | ✅ `Tests 9 passed (9)`                                                     |

## Honestidade sobre a força deste teste

O teste que falha na versão antiga
(`returns undefined rather than the promise, matching the void-typed prop`)
verifica o **contrato de tipo**, não um bug observável pelo usuário. Diferente
de `auth.tsx` e `stadiums.ts`, aqui não há sintoma de runtime reproduzido — a
Promise descartada não causava travamento conhecido. Os outros 8 testes são
caracterização e passam nas duas versões.
