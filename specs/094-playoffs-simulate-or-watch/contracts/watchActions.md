# Contract: watching a playoff round

All are Server Actions built with `playerAction` (refusals are `ActionResult` errors, never thrown
messages), `refreshes: false`.

## Guard (shared by the pages and the actions)

The season must be the player's career's current season, in the playoffs, and the week its current
week; the card's `playoffChoices.watch` must be true for the player (out, eliminated, or the 1
seed's bye). A game must be a playoff game of that week without the player's team. Anything else is
`not_allowed` (actions) or a redirect to the Central (pages).

## Round state (`WatchedRound`)

```ts
{
  week: number;
  playoffRound: PlayoffRound;
  revealedUntil: number; // round clock, game-clock seconds; the next tick starts here
  endsAt: number; // the round's last play start + 1 (overtime included)
  games: Array<{
    id: string;
    home: TeamSummary;
    away: TeamSummary;
    homeScore: number;
    awayScore: number;
    quarter: number;
    timeRemaining: string;
    possession: 'home' | 'away' | null;
    status: 'scheduled' | 'in_progress' | 'completed';
  }>;
  scoring: Array<{
    // scoring plays revealed by this call, in clock order; an
    gameId: string; // extra point rides on its touchdown (scoringPlay.ts)
    team: 'home' | 'away';
    kind: 'touchdown' | 'field_goal' | 'safety' | 'two_point';
    quarter: number;
    time: string;
    description: string;
  }>;
  complete: boolean; // every game final
}
```

## `watchRound({ week }) → { kind: 'round'; round: WatchedRound } | { kind: 'seasonComplete' }`

1. Guard.
2. The week has `scheduled` games → decide them (`decideRoundGames`).
3. Every game of the week is completed → `advanceSeasonWeek` for `week` (`via: 'watch'`, sends
   `week_advanced`); a `season_completed` transition answers `{ kind: 'seasonComplete' }`; when the
   player's team plays in the new round (the 1 seed after its bye) refuse with `not_allowed` ("Your
   team plays this round"); otherwise decide the new week.
4. Answer the round's state with `scoring` holding every scoring play revealed so far (a reopened
   round shows its feed).
5. Send `playoff_watch_opened` (`view: 'round'`, `joined` from the round clock).

## `watchTick({ week, until }) → WatchedRound`

In one transaction, with the season row locked:

1. `until ≤ revealedUntil` → reveal nothing, answer the state (`scoring: []`).
2. Otherwise reveal the week up to `min(until, endsAt)` with `revealWeekGames` and answer the state
   with the scoring plays revealed by this call.
3. When this call made the round complete: send `playoff_watch_ended` (`view: 'round'`,
   `ended_by: 'watched'`).

## `watchRoundToEnd({ week }) → WatchedRound`

As `watchTick` with `until = endsAt`; `ended_by: 'skipped_to_end'`.

## One game: `watchSnap({ gameId, snap }) → WatchedSnap`, `readWatchState({ gameId })`

In one transaction, with the season row locked:

1. Read the game's first unrevealed decided play. None → refuse with `game_over`
   (`readWatchState` answers the game as it stands, `nextSnap: null`).
2. Its ordinal ≠ `snap` → refuse with `stale_snap` and `currentSnap` (the round screen, another tab
   or a retry moved it; nothing is revealed), as a live snap does.
3. Otherwise reveal the week up to that play's start + 1 and answer that snap's play and follow-ups,
   the game's state and the week's scoreboard, in the live `playSnap` answer's shape.
4. The call that reveals the final sends `playoff_watch_ended` (`view: 'game'`, `ended_by: 'watched'`).

`readWatchState` answers the game as a reopened live game reads it (after a stale snap). The live
engine plays a watched game through these two: `lib/gamePlay/watchedGames.ts` marks the game and
`requestSnap` / `readLiveGame` pick the watch actions for it; `userTeamId: null` keeps every
decision out.

`WatchedPlays` is in [../data-model.md](../data-model.md).

## Pages

- `app/play/watch/page.tsx` — the round screen for the season's current week. Calls `watchRound` on
  load through its data read (same rules); the Central's **Watch the games** navigates here.
- `app/play/watch/[gameId]/page.tsx` — one game. In progress: opens on the plays revealed so far,
  continues with `watchSnap`. Completed: shows the final. Sends `playoff_watch_opened`
  (`view: 'game'`).

## Round screen

- A list (two columns from `md` up) of game rows: both teams' marks and abbreviations, score, quarter
  and clock, a ball icon on the team with possession, FINAL when done. A row flashes on a score.
- The feed beside it (under it on a phone): newest scoring play first, with the team mark, "TD",
  "FG", quarter and clock, and the description.
- Controls: play/pause, speed (×0.5, ×1, ×2), **Skip to end**, **Simulate the rest** (when the card
  would offer it).
- Pressing a row still in progress opens `/play/watch/[gameId]`.
- Round complete: **Watch the <next round>** (when the season goes on and the team does not play in
  it), **Simulate the rest**, **Back to the Central**.
- A failed tick pauses with "Try again", never a made-up score (principle IV).

## Opened game screen

- `WatchScreen` → `SpectatorPlayProvider` → `LiveGameBroadcast` in spectator mode.
- Controls: play/pause, speed, **Simulate the rest**, **Back to the round**.
- Absent: play calls, tactical prompts, decision toasts, FAST SIM (the owner keeps it for the
  player's own games), the coin toss scene.
- Final: **Back to the round**.
