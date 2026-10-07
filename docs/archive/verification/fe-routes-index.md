# `packages/frontend/src/routes/index.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

`void navigate(...)` e `onClick={handleSignOut}` como arrow wrapper.

Regra: `no-floating-promises / no-misused-promises`. Nem o que é chamado nem quando muda — só o descarte explícito
da Promise.

## Teste

`src/routes/index.test.tsx (novo)` — 5 testes.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 5 passed (5) |
| NOVA   | ✅ 5 passed (5) |

Passa nas duas versões → mudança inerte.
