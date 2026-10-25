# Implementation Plan: Standings PCT Counts a Tie as Half a Win and Prints 1.000

**Branch**: `lpansarini/red-38-pct-da-tabela-de-divisao-em-standings-empate-vale-derrota-e` |
**Date**: 2026-10-24 | **Spec**: [spec.md](spec.md)

## Summary

- `divisionStandings.tsx`: PCT from `winPercentage` in `@endzone/league/domains/standings`, the
  function the Central's division table gets its number from on the server. It has no imports, so
  the client bundle takes only that function (`@endzone/league` is already in `transpilePackages`).
- `game/lib/career/pctLabel.ts`: the Central's PCT format, moved out of `divisionTable.tsx` so both
  tables print the same way (next to `recordLabel`, which both tables' records follow).
- `divisionStandings.test.tsx`: 1-0-0 prints 1.000, 1-0-1 .750 and 0-0-0 .000; before the fix it
  read .000 for 1-0-0. The Central's own test already covers 1.000.
