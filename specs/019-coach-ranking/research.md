# Research: Coach ranking

## When points are stored

- **Decision**: in `advanceSeasonWeek`'s transaction, after `recordWeekPress`: the career team's game
  of the week (regular season or playoffs) is found, its rating gap read from the lineup strength of
  both teams, and a row written; the unique key (`career_id`, `game_id`) makes a repeat a no-op.
- **Why**: the game is final and the playoff weeks are covered (the job's `recordWeekJob` stops at the
  regular season, so the ranking reads its own game).
- **Alternative**: computing points on read from the games (a rating at the time of the game would be
  lost, and rosters change).

## The points

- Base 10 for a win, 5 for a tie, 0 for a loss. Bonus for a win or tie against a higher-rated team: 1
  per rating point of difference, at most 10 for a win and 5 for a tie. Beating a weaker team earns no
  bonus. A playoff game doubles the total.
- Rating is `lineupStrength` (the average overall rating of the starters), read from the career's
  rosters for both teams when the game is recorded.

## The boards

- The read aggregates the rows by user, season and calendar week (Monday, UTC) with the sum of points
  and the time of the last game, for visible, non-admin users only. The pure `buildBoards` turns those
  rows and the clock into the boards:
  - week: the sums of the current week; the earlier comparison is the previous week's board;
  - best season: the largest season sum of each user; the comparison is the same board with only the
    rows recorded before one week ago;
  - career: the sum of all rows; the comparison as for the season board.
- Order: points, then the time the user reached them (the last game's time, earlier first), then the
  username. The change is the comparison position minus the current one, and `new` when the user
  was not on the comparison board.
- Top 100 per board.

## Visibility

- `users.show_in_ranking boolean default true`, set by a Server Action from the profile; admins (the
  `admins` table) are left out in the read.

## The page

- `/ranking`, public, English text, outside `/play`, so the game's release flag does not hide it. A
  signed-in visitor (the shared session cookie) has their own row highlighted; no sign-in is asked.

## Left out of this version

- A page per coach, the history of past weeks, notifications and any moderation of usernames.
- A backfill for games recorded before this release.
