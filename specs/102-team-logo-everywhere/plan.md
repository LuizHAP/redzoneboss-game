# Implementation Plan: A team's logo wherever its abbreviation shows

**Branch**: `lpansarini/red-102-logo-do-time-em-todo-lugar-onde-aparece-a-sigla` | **Date**: 2026-11-04 | **Spec**: [spec.md](spec.md)

## Summary

Add `TeamLabel` (mark plus abbreviation), carry team mark data in the week games and the game
history, use it in every label the audit found, and add a test that lists the files that write an
abbreviation.

## Technical Context

React 19, Vitest and Testing Library in `packages/website`. No database change, no new dependency.

## Constitution Check

I–V: presentation only; each changed component keeps its tests and gains one for the mark. VI: the
spec's Measurement is "None".

## Audit (done on `origin/main` b006430c)

Already on `TeamMark`: HQ, calendar, standings tables, franchise picker, broadcast scoreboard,
play-by-play list, drive summary. Still text: `weekScoreboard`, `gameHighlight`, `tacticalPrompts`,
`playerStatsPanel`, `teamStatsSummary`, `gameFinalModal`, `coinTossScene`, `playCaption`,
`playByPlayCommentary` badges, `recentMeetings`, `gameHistory`, `strengthBar`, `endZone`,
`replayStage`.

## Design

- `components/team/teamLabel/teamLabel.tsx`: `TeamMark` (`xs` or `sm`) then the abbreviation.
- `BackgroundGame` and `WeekGame` gain `homeTeam` and `awayTeam` (the `TeamMark` fields); built in
  `server/data/games/gamePageParts.ts` from the schedule's team rows.
- `GameHistoryRow` (`opponent`) gains the opponent's mark data in `getTeamGames.ts`.
- Allowed text: `endZone` (field art), `replayStage` and `playByPlayCommentary` descriptions
  (sentences), `strengthBar` (a sentence).
- Coverage test: `game/components/team/teamLabel/teamLabelCoverage.test.ts` scans `.tsx` files
  under `components` and `screens` for `abbreviation`/`Abbr` in JSX and checks each against the
  allowed list.

## Order

1. `TeamLabel` and its test; the coverage test with the full list (fails).
2. Week scoreboard data and component; the prompts; the panels and the rest.
3. Coverage test green; typecheck, lint, tests; browser check of the real league and the demo.
