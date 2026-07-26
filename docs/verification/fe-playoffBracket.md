# `packages/frontend/src/components/schedule/playoffBracket.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

`onClick={handleGeneratePlayoffs}` virou arrow wrapper com `void`.

Regra: `no-misused-promises`. Nem o que é chamado nem quando muda — só o descarte explícito
da Promise.

## Teste

`src/components/schedule/playoffBracket.test.tsx (novo)` — 6 testes.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 6 passed (6) |
| NOVA   | ✅ 6 passed (6) |

Passa nas duas versões → mudança inerte.
