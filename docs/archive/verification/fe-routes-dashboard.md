# `packages/frontend/src/routes/dashboard.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

`void navigate(...)` no guard e em todos os handlers de navegação (roster, schedule, standings, game), + wrappers em `onResetSeason`, `onStartSeason` e nos dois botões de Development Tools. 11 pontos no total.

## Teste

`src/routes/dashboard.test.tsx` — **novo**, esta página não tinha nenhum teste antes.
Cobre: guarda de franquia, as três ações de navegação do QuickActions, Change Team, e o reset de temporada (confirmado e cancelado). `confirm`/`alert`/`location.reload` são stubbados.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 9 passed (9) |
| NOVA   | ✅ 9 passed (9) |

Passa nas duas versões → mudança inerte.
