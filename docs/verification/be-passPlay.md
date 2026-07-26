# `packages/backend/src/simulation/playGenerator/passPlay/passPlay.ts`

**Tipo:** REFATORAÇÃO · **Status:** 🟡 verificado, falta commit

## Mudança

```diff
-  const weatherType =
-    modifiers.weather.type === 'dome'
-      ? 'dome'
-      : modifiers.weather.type === 'clear'
-        ? 'clear'
-        : modifiers.weather.type;
+  // WeatherCondition['type'] já é exatamente a união que o calculator aceita.
+  const weatherType = modifiers.weather.type;
...
-    weatherType as any
+    weatherType
```

A cadeia de ternários era identidade: cada braço devolvia o próprio valor testado.
Existia só para contornar o `as any`, que por sua vez existia porque o tipo estava
degradado (ver `.ai/lessons.md`).

## Teste

`src/simulation/playGenerator/passPlay/passPlay.test.ts` — 12 testes.

## Resultado

| Versão | Resultado           |
| ------ | ------------------- |
| ANTIGA | ✅ `12 passed (12)` |
| NOVA   | ✅ `12 passed (12)` |

## Cobertura

**100%** stmts / 100% branch / 100% funcs / 100% lines.
