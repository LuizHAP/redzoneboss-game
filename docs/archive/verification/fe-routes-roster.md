# `packages/frontend/src/routes/roster.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

`void navigate(...)` no guard e em `handleChangeFranchise`, + wrappers nos botões Refresh e Change Team.

## Teste

`src/routes/roster.test.tsx` — **novo**, esta página não tinha nenhum teste antes.
Cobre: guarda de franquia, fetch do elenco, erro de rede, refetch pelo Refresh, e o fluxo Change Team — incluindo que a navegação só acontece **depois** de `clearFranchise` resolver.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 7 passed (7) |
| NOVA   | ✅ 7 passed (7) |

Passa nas duas versões → mudança inerte.
