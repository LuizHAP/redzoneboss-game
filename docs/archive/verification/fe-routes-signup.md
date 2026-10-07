# `packages/frontend/src/routes/signup.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

`void navigate({ to: '/' })`.

Regra: `no-floating-promises`. Nem o que é chamado nem quando muda — só o descarte explícito
da Promise.

## Teste

`src/routes/signup.test.tsx (novo)` — 4 testes.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 4 passed (4) |
| NOVA   | ✅ 4 passed (4) |

Passa nas duas versões → mudança inerte.
