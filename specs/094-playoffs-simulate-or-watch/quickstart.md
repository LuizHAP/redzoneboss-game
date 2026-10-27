# Quickstart: validating playoffs without your team

## Prerequisites

- Local Supabase running, the stack running from this worktree (`.worktrees/red-94`), the game flag
  on (`update feature_flags set enabled = true where key = 'game'`).
- A career at the end of the regular season. Playing there by hand takes a whole season; until
  RED-96 exists, reach week 17 by advancing locally from the Central (the advance simulates every
  game). Start from a fresh `yarn db:reset` (the owner allows local resets).
- To get each case: pick a weak team for "missed the playoffs", a playoff team and lose its Wild
  Card game (simulate it instantly until it loses) for "eliminated", a 1 seed for the bye.

## Automated

```bash
yarn workspace @endzone/league run test src/domains/hub src/services/season src/services/watchGame src/services/backgroundGameSimulation
yarn workspace @endzone/website run test game/server/actions/watch game/hooks/useSimulateRest game/hooks/useRoundClock game/screens/watchRoundScreen game/components/hq game/lib/gamePlay
yarn test && yarn typecheck && yarn lint && yarn prettier --check .
```

The season-equality test (SC-003) plays the same career three ways (round by round, the shortcut,
watching every round) and compares every playoff game's teams and score, every team's finish and
the champion.

## Manual scenarios (at `http://localhost:3000/play`)

1. **Shortcut after a Wild Card loss** (SC-001): on the card that shows the loss, both choices are
   there. Press **Simulate the rest**: the button names each round in turn, then the Central shows
   the season-complete card and the **Playoff bracket** block with every round's scores. One click.
2. **Missed the playoffs → watch the rounds** (SC-002, SC-002a): with the playoffs set and no seed,
   press **Watch the games**: the round screen shows the six Wild Card games at kickoff, their
   clocks running together. Time it: kickoff to every final in 90 to 150 s at ×1. Each touchdown
   appears in the feed with the team, quarter, clock and description, and the round holds on it.
   **Watch the Divisional round**, and so on to the Super Bowl. Every final and scoring play
   matches the Schedule's box score of that game.
3. **Open one game** (Story 3): during a round, press a game in progress: its broadcast opens where
   it is, with its play-by-play from kickoff, no play calls and no 4th-down prompt. Follow it a
   quarter, press **Back to the round**: the other games moved on with it.
4. **Leave mid-round** (Story 4): leave a watched round at halftime, press **Simulate the rest** on
   the Central. The season ends; every game of that round has the score it was heading to (check
   with the `decided_plays` final rows) and counts once in the standings.
5. **Reopen** (FR-014): open `/play/watch` and a watched game's address after their finals: the
   finals show, nothing is counted again (team records unchanged).
6. **1 seed bye**: only **Watch the games** is offered in the Wild Card week; at the end of the
   round there is no **Watch the Divisional round**: the player goes back to the Central for their
   own game.
7. **Failure stop** (Story 6): make one advance fail (stop the local database briefly during the
   shortcut); the card shows the failure with **Try again**; restore it and retry: the season ends
   on the season-complete card.

## Analytics

With `NEXT_PUBLIC_POSTHOG_KEY` unset nothing is sent; the tests read `serverEventsForTest` for
`week_advanced` (`via`), `playoff_watch_opened` and `playoff_watch_ended`. After the merge,
`/sync-dashboards` writes the three engagement charts.

## Run on 2026-10-26 (local stack from `.worktrees/red-94`, local account's career)

The 2027 and 2028 regular seasons were closed in the local database with Green Bay losing every
game (`yarn db:reset` not needed), then the playoffs were started from the Central.

| Scenario            | Result                                                                                                                                                                                                                                                                                                                                                                | Evidence                                                           |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1. Shortcut         | Pass. From Divisional (mid-watch) **Simulate the rest** ran to the season-complete card and the bracket band.                                                                                                                                                                                                                                                         | `scratchpad/pw/champion2.png`                                      |
| 2. Watch the rounds | Pass. Six Wild Card games on one clock; touchdowns and field goals in the feed with the team, quarter, clock and play; the scoring game flagged. Skip to end, then **Watch the Divisional round**. Found and fixed: the clock crawled (ticks started from the last revealed play), every game flagged after a skip, the bracket pushed the right column off the page. | `round-running.png`, `round-end-dark.png`, `divisional-mobile.png` |
| 3. Open one game    | Pass. Opens where the game is, paused, play-by-play so far, no FAST SIM, no 4th-down prompt (opened on a 4th & 8); plays at the live pace once resumed; **Back to the round** finds every game moved on. Found and fixed: a round tick landing while the game page opened made its first snap stale (the round clock now stops on open).                              | `watch-game-open.png`                                              |
| 4. Leave mid-round  | Pass in the tests (`leaveMidRound.test.ts`); in the browser, simulating the rest from a half-watched Divisional ended every game.                                                                                                                                                                                                                                     | —                                                                  |
| 5. Reopen           | Pass after a fix: a finished game reopened on its final with the box score and **Back to the round**. Found and fixed: Next restored the page with its first props, showing the game where it was first opened (the screen is now keyed by the server's state).                                                                                                       | `watch-game-final2.png`                                            |
| 6. 1 seed bye       | Pass in the tests (card offers only watching; no next round at the round's end). Not run in the browser.                                                                                                                                                                                                                                                              | `playoffChoices.test.ts`, `watchRoundScreen.test.tsx`              |
| 7. Failure stop     | Pass in the tests (`advanceSeasonWeekFailure.test.ts`, `useSimulateRest.test.ts`). Not run in the browser: stopping the owner's database mid-run was not done.                                                                                                                                                                                                        | —                                                                  |

Screenshots are in the session's scratchpad (`…/scratchpad/pw/`), not in the repository.
