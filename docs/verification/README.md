# Verificação pré-commit das mudanças de ESLint/Prettier

Índice de retomada. Cada arquivo com mudança **semântica** (comportamental) tem um
documento próprio nesta pasta registrando: teste usado, resultado na versão ANTIGA,
resultado na versão NOVA, e cobertura.

**Status: concluído.** Todas as 136 mudanças foram verificadas e commitadas.

## Protocolo aplicado a cada arquivo

1. Guardar a versão nova do arquivo-fonte.
2. Restaurar a versão de `HEAD` (antiga) **mantendo o teste novo**.
3. Rodar o teste → resultado ANTIGO.
4. Restaurar a versão nova.
5. Rodar o teste → resultado NOVO.
6. Medir cobertura das **linhas alteradas** (não só a % do arquivo).

Dois desfechos são aceitos:

- **REFATORAÇÃO** — teste passa em ANTIGO **e** NOVO. Prova que a mudança é inerte.
- **CORREÇÃO DE BUG** — teste **falha** em ANTIGO e passa em NOVO, reproduzindo o
  sintoma real (política do `CLAUDE.md`).

Harness: `verify.sh <pacote> <arquivo-fonte> <arquivo-de-teste>`

## Pré-requisito de ambiente — RESOLVIDO

Durante este trabalho o `better-sqlite3` 11.10.0 só carregava no Node 22 (o binário
era ABI 127) e **14 arquivos de teste do backend falhavam por ambiente, não por
código**. Isso foi corrigido depois, num trabalho separado:

- `better-sqlite3` subiu para 12.11.1, que tem prebuild para Node 22/24/25/26
- o projeto passou a fixar **Node 24.18.0** no `.nvmrc`
- o gerenciador passou a ser **Yarn 4** via Corepack

Hoje basta `nvm use && corepack enable && yarn install`. Os números de teste
registrados nos documentos abaixo foram medidos no Node 22 com npm; a suíte segue
verde no Node 24 com Yarn.

## Baselines (Node 22, tudo verde dos dois lados)

| Pacote   | HEAD inicial   | Depois de tudo |
| -------- | -------------- | -------------- |
| backend  | 74 arq / 952 ✓ | 77 arq / 986 ✓ |
| frontend | 43 arq / 639 ✓ | 62 arq / 763 ✓ |
| shared   | 1 arq / 29 ✓   | 1 arq / 29 ✓   |

`typecheck` e `lint --max-warnings 0` limpos.

## Classificação das 136 mudanças

| Grupo                                | Qtd | Tratamento                                    |
| ------------------------------------ | --- | --------------------------------------------- |
| A. Docs / config sem lógica          | ~63 | Sem teste (`.md`, `.json`, `.css`, `.yml`)    |
| B. Fonte reformatado só por Prettier | 19  | Equivalência mecânica provada                 |
| C. Arquivos de teste alterados       | 9   | Provados pelas baselines HEAD vs working tree |
| D. Mudança semântica em fonte        | 28  | Protocolo completo, um doc por arquivo        |

Sobre o Grupo B: provado que `prettier(versão de HEAD)` é **byte a byte idêntico** à
versão nova, então nenhum comportamento pode ter mudado e nenhum teste foi escrito —
a equivalência mecânica é garantia mais forte. Ver [PRETTIER_ONLY.md](PRETTIER_ONLY.md).

## Grupo D — resultado

### Correções de bug real (teste falha na versão antiga)

| Arquivo                      | Doc                   | Sintoma na versão antiga            |
| ---------------------------- | --------------------- | ----------------------------------- |
| `backend routes/stadiums.ts` | [doc](be-stadiums.md) | requisição **pendura** (timeout 5s) |
| `frontend lib/auth.tsx`      | [doc](fe-auth.md)     | app **travado na tela de loading**  |

### Correções de contrato de tipo (falha antiga é o tipo, não comportamento)

| Arquivo                                              | Doc                               |
| ---------------------------------------------------- | --------------------------------- |
| `hooks/useLiveGameBroadcast/useLiveGameBroadcast.ts` | [doc](fe-useLiveGameBroadcast.md) |
| `electron/main.ts`                                   | [doc](fe-electron-main.md)        |

### Refatorações inertes (passa nas duas versões)

**Backend**

| Arquivo                                              | Doc                                       | Cobertura          |
| ---------------------------------------------------- | ----------------------------------------- | ------------------ |
| `domains/standings/tiebreakerHelper.ts`              | [doc](be-tiebreakerHelper.md)             | 100%               |
| `repositories/game/drizzleGameRepository.ts`         | [doc](be-drizzleGameRepository.md)        | 76,8%              |
| `repositories/stats/drizzlePlayerStatsRepository.ts` | [doc](be-drizzlePlayerStatsRepository.md) | 100%               |
| `services/playerDevelopment/playerDevelopment.ts`    | [doc](be-playerDevelopment.md)            | 37,5% → **67,2%**  |
| `services/playerStatsTracker/playerStatsTracker.ts`  | [doc](be-playerStatsTracker.md)           | linhas alteradas ✓ |
| `simulation/playGenerator/passPlay/passPlay.ts`      | [doc](be-passPlay.md)                     | 100%               |

**Frontend**

| Arquivo                                             | Doc                              | Testes |
| --------------------------------------------------- | -------------------------------- | ------ |
| `hooks/useLiveGameBroadcast/useBroadcastUiState.ts` | [doc](fe-useBroadcastUiState.md) | 10     |
| `components/liveGameUi/liveGameBroadcast.tsx`       | [doc](fe-liveGameBroadcast.md)   | 7      |
| `components/onboarding/helpMenu.tsx`                | [doc](fe-helpMenu.md)            | 6      |
| `components/roster/playerDetailsModal.tsx`          | [doc](fe-playerDetailsModal.md)  | 7      |
| `components/schedule/playoffBracket.tsx`            | [doc](fe-playoffBracket.md)      | 6      |
| `components/schedule/scheduleView.tsx`              | [doc](fe-scheduleView.md)        | 5      |
| `components/standings/playerPerformance.tsx`        | [doc](fe-playerPerformance.md)   | 5      |
| `routes/index.tsx`                                  | [doc](fe-routes-index.md)        | 5      |
| `routes/login.tsx`                                  | [doc](fe-routes-login.md)        | 6      |
| `routes/signup.tsx`                                 | [doc](fe-routes-signup.md)       | 4      |
| `routes/game.$gameId.tsx`                           | [doc](fe-routes-game.md)         | 4      |
| `routes/dashboard.tsx`                              | [doc](fe-routes-dashboard.md)    | 9      |
| `routes/franchise.tsx`                              | [doc](fe-routes-franchise.md)    | 9      |
| `routes/profile.tsx`                                | [doc](fe-routes-profile.md)      | 7      |
| `routes/roster.tsx`                                 | [doc](fe-routes-roster.md)       | 7      |
| `routes/schedule.tsx`                               | [doc](fe-routes-schedule.md)     | 7      |
| `routes/standings.tsx`                              | [doc](fe-routes-standings.md)    | 6      |

16 desses arquivos não tinham **nenhum** teste antes deste trabalho.
