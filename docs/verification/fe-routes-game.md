# `packages/frontend/src/routes/game.$gameId.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

`onClick={() => navigate({ to: "/schedule" })}` virou bloco com `void`.

Regra: `no-floating-promises`. Nem o que é chamado nem quando muda — só o descarte explícito
da Promise.

## Teste

`src/routes/game.$gameId.test.tsx (novo)` — 4 testes.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 4 passed (4) |
| NOVA   | ✅ 4 passed (4) |

Passa nas duas versões → mudança inerte.
