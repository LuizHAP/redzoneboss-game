# `packages/frontend/src/components/schedule/scheduleView.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

`onClick={handleCreateSeason}` virou arrow wrapper com `void`.

Regra: `no-misused-promises`. Nem o que é chamado nem quando muda — só o descarte explícito
da Promise.

## Teste

`src/components/schedule/scheduleView.test.tsx (novo)` — 5 testes.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 5 passed (5) |
| NOVA   | ✅ 5 passed (5) |

Passa nas duas versões → mudança inerte.
