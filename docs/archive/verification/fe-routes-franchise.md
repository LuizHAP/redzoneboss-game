# `packages/frontend/src/routes/franchise.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

`void navigate({ to: "/dashboard" })` no guard de "já selecionada" e após seleção bem-sucedida, + wrappers nos dois onClick de card de time e no `onSelect` do modal.

## Teste

`src/routes/franchise.test.tsx` — **novo**, esta página não tinha nenhum teste antes.
Cobre: guarda (redireciona / `change: true` mantém na página / loading / não autenticado), lista de times, erro, abertura do modal, e a seleção — incluindo que **não navega** se `selectFranchise` rejeitar.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 9 passed (9) |
| NOVA   | ✅ 9 passed (9) |

Passa nas duas versões → mudança inerte.
