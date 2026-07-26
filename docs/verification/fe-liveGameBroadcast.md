# `packages/frontend/src/components/liveGameUi/liveGameBroadcast.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

Handlers `async` passados direto em props tipadas como `void` (`onSimulateInstantly`, `onContinueToNextWeek`) viraram arrow wrappers com `void`.

Regra: `no-misused-promises`. Nem o que é chamado nem quando muda — só o descarte explícito
da Promise.

## Teste

`src/components/liveGameUi/liveGameBroadcast.test.tsx (já existia)` — 7 testes.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 7 passed (7) |
| NOVA   | ✅ 7 passed (7) |

Passa nas duas versões → mudança inerte.
