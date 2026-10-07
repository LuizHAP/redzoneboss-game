# `packages/frontend/src/hooks/useLiveGameBroadcast/useBroadcastUiState.ts`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

`void` em `document.documentElement.requestFullscreen()` e `document.exitFullscreen()` — a Fullscreen API devolve Promise que era descartada.

Regra: `no-floating-promises`. Nem o que é chamado nem quando muda — só o descarte explícito
da Promise.

## Teste

`src/hooks/useLiveGameBroadcast/useBroadcastUiState.test.ts (novo)` — 10 testes: toggle de fullscreen (entrar/sair), rejeição sem vazar para o caller, modal de fim de jogo, fluxo de pause, handleDecision.

## Resultado

| Versão | Resultado         |
| ------ | ----------------- |
| ANTIGA | ✅ 10 passed (10) |
| NOVA   | ✅ 10 passed (10) |

Passa nas duas versões → mudança inerte.
