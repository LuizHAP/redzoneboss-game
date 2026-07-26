# `packages/frontend/src/components/roster/playerDetailsModal.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

`onClick={() => handleAction(...)}` virou arrow wrapper com `void`.

Regra: `no-misused-promises`. Nem o que é chamado nem quando muda — só o descarte explícito
da Promise.

## Teste

`src/components/roster/playerDetailsModal.test.tsx (novo)` — 7 testes.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 7 passed (7) |
| NOVA   | ✅ 7 passed (7) |

Passa nas duas versões → mudança inerte.
