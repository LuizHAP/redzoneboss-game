# `packages/frontend/src/routes/standings.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

10 wrappers em setters do nuqs `useQueryState` (que devolvem Promise) + `void navigate` no botão Dashboard.

## Teste

`src/routes/standings.test.tsx` — **novo**, esta página não tinha nenhum teste antes.
Usa `NuqsTestingAdapter` com `onUrlUpdate` para capturar o que os setters empurram para a query string. Cobre: render, aba padrão, aba vinda da URL, botão Dashboard, e a troca de aba escrevendo `tab=games`.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 6 passed (6) |
| NOVA   | ✅ 6 passed (6) |

Passa nas duas versões → mudança inerte.
