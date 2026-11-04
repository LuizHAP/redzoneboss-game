# Tasks: A team's logo wherever its abbreviation shows

- [x] T001 `TeamLabel` in `packages/website/game/components/team/teamLabel/` with its test (logo, box fallback, broken logo)
- [x] T002 Coverage test `teamLabelCoverage.test.ts` listing the files that write an abbreviation (fails first)
- [x] T003 [US1] `BackgroundGame`/`WeekGame` carry both teams' mark data; `gamePageParts.ts` fills it; `weekScoreboard` and `gameHighlight` use `TeamLabel`; tests
- [x] T004 [US2] `tacticalPrompts` (header and score line) use the mark; the pause modal's Decisions tab shows it; tests
- [x] T005 [US3] `playerStatsPanel`, `teamStatsSummary`, `gameFinalModal`, `coinTossScene`, `playCaption`, the play-by-play badges, `recentMeetings`, `gameHistory` (data in `getTeamGames.ts`), `franchiseScreen`, `profileScreen` where they label a team
- [x] T006 Allowed list in the coverage test (end zone art, replay word lines, commentary and OVR sentences), each with its reason; the test passes
- [x] T007 `yarn typecheck`, `yarn lint`, `yarn test:website` (done); browser check with the real league and the demo league on the owner's server (pending, owner)

## Notes

- `TeamLabel` is the mark (`xs`, or `sm` in the play list) plus the abbreviation. The coverage test
  (`teamLabelCoverage.test.ts`) lets a file write an abbreviation when it also draws a mark, and
  lists the rest with their reasons: the end-zone art, the replay's word lines, the OVR sentence,
  the franchise filter, the commentary's team-name table and the coin's own logo face.
- The pause modal's Play-by-play tab gets the teams, so each play shows the offense's logo.
- The profile's favorite team and the final summary's team cards use the mark too.
