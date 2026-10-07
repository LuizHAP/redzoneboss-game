# `packages/frontend/src/components/onboarding/helpMenu.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

`void navigate({ to: ... })` em dois pontos.

Regra: `no-floating-promises`. Nem o que é chamado nem quando muda — só o descarte explícito
da Promise.

## Teste

`src/components/onboarding/helpMenu.test.tsx (novo)` — 6 testes.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 6 passed (6) |
| NOVA   | ✅ 6 passed (6) |

Passa nas duas versões → mudança inerte.
