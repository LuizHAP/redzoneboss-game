# Feature Specification: Standings PCT Counts a Tie as Half a Win and Prints 1.000

**Linear**: RED-38 (https://linear.app/redzonegame/issue/RED-38/pct-da-tabela-de-divisao-em-standings-empate-vale-derrota-e-campanha)

**Feature Branch**: `lpansarini/red-38-pct-da-tabela-de-divisao-em-standings-empate-vale-derrota-e`

**Created**: 2026-10-24

**Status**: Draft

**Input**: User description: "Linear RED-38, filed on 2026-10-08; the owner said to continue after
RED-89 on 2026-10-24."

## Original Issue

**RED-38: PCT da tabela de divisão em Standings: empate vale derrota e campanha perfeita sai .000**

Team RedzoneGame · project Modo Carreira · no milestone · label Bug · priority Medium · created
2026-10-08 · no comments.

> ## Contexto
>
> `getWinPercentage` em `packages/frontend/src/components/standings/divisionStandings.tsx` calcula
> o PCT como vitórias / jogos, então um empate vale zero: 1-0-1 aparece como .500. Na NFL, e no
> resto do backend (`domains/standings/winPercentage.ts`), o empate vale meia vitória: 1-0-1 é
> .750. A tabela de divisão da Central (RED-9) usa a regra do backend, então numa divisão com empate
> as duas telas mostram PCT diferentes, embora a ordem e o W-L-T batam.
>
> A mesma função erra a campanha perfeita: `(wins / total).toFixed(3).slice(1)` transforma 1.000 em
> ".000". Em 8 de outubro de 2026, na semana 2, Standings mostrou MIN, CHI e GB com 1-0-0 e PCT
> .000, enquanto a Central mostrou 1.000.
>
> ## Escopo
>
> - Calcular o PCT da tabela de divisão em Standings com o empate valendo meia vitória.
> - Imprimir 1.000 para uma campanha sem derrotas nem empates.
> - Testes que reproduzem o .500 de hoje para 1-0-1 e o .000 para 1-0-0 antes da correção.
>
> ## Pronto quando
>
> - 1-0-1 aparece como .750 e 1-0-0 como 1.000 em Standings e na Central.
> - O teste falha com a correção revertida.

The component has since moved to `packages/website/game/components/standings/divisionStandings.tsx`
(RED-46) and the backend rule to `packages/league/src/domains/standings/winPercentage.ts`; the bug
is unchanged there.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Standings and the Central show the same PCT (Priority: P1)

A player opens Standings and reads each team's PCT the NFL way, the same number the Central's
division table shows.

**Independent Test**: render the Standings division table with a 1-0-1 team and a 1-0-0 team.

**Acceptance Scenarios**:

1. **Given** a team at 1-0-1, **When** Standings shows its division, **Then** its PCT reads .750.
2. **Given** a team at 1-0-0, **When** Standings shows its division, **Then** its PCT reads 1.000.
3. **Given** a team before its first game, **When** Standings shows it, **Then** its PCT reads .000.

## Requirements _(mandatory)_

- **FR-001**: Standings MUST compute PCT with the league's rule (a tie counts as half a win), the one
  the Central's division table gets from the server.
- **FR-002**: Standings MUST print PCT the way the Central does: three decimals, the leading zero
  dropped, so a perfect record reads 1.000.
- **FR-003**: A test MUST show .750 and 1.000 and fail with the fix reverted.

## Success Criteria _(mandatory)_

- **SC-001**: For any record, Standings and the Central print the same PCT.

## Assumptions

- Only the Standings division table is wrong; the Central already prints 1.000 (its test covers it)
  and computes on the server with the league's rule.
