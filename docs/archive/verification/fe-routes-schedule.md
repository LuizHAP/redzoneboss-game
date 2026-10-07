# `packages/frontend/src/routes/schedule.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

`void navigate({ to: "/franchise" })` no effect de guarda + wrapper no onClick do botão Dashboard.

## Teste

`src/routes/schedule.test.tsx` — **novo**, esta página não tinha nenhum teste antes.
Cobre: guarda de franquia (redireciona / não redireciona durante loading / não redireciona com franquia), cabeçalho, botão Dashboard, e as duas abas.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 7 passed (7) |
| NOVA   | ✅ 7 passed (7) |

Passa nas duas versões → mudança inerte.
