# Quickstart: Players on the live field

Run against the local Supabase only. Prerequisites: `yarn db:start`, the game flag on (see
CLAUDE.md), a career started, the site already running (never started by an agent).

## Automated

```bash
yarn workspace @endzone/league run test src/domains/playSketch src/services/backgroundGameSimulation
yarn test:website
yarn test          # the full suite of every touched workspace
yarn typecheck && yarn lint && yarn prettier --check .
```

Expected: green, and the seeded game snapshots in
`packages/league/src/services/backgroundGameSimulation/__snapshots__/` unchanged (SC-002).

## By hand (Orca browser)

1. Open a live game of the career (`/play/game/<id>`) at Detailed. Expected: before each run or pass
   both teams line up (offense in its color, defense in white), then the play runs.
2. A run: the carrier goes to the side the narration says and stops on the yard line it gives, met by
   the named tackler; the line of scrimmage moves by the yards.
3. A completed pass: the named receiver runs his route, the ball arcs to him with a shadow, he runs on
   and is brought down where the yards say. An incomplete pass lands near the target; a sack and an
   interception show the named defender.
4. Hover any player (tap on a phone). Expected: number, name, position, rating and team, with a
   highlight; it closes when the pointer leaves.
5. Press Replay, then Slow motion and Replay again. Expected: the same play from the line-up, slower
   the second time; the scoreboard and play-by-play do not move; the next snap waits.
6. Switch to Fast. Expected: plays start at the snap and are short; Sim to End animates nothing.
7. A punt, a field goal and a kickoff. Expected: today's ball scene, no players.
8. Leave and reopen the game. Expected: the next snaps have players; nothing older is replayed.
9. 390px wide and light theme. Expected: all 22 players visible, no horizontal scroll, labels
   readable; with reduced motion on, plays jump to their end frame.
10. Compare with the artboards `Live · Campo com jogadores`, `Live · Replay do lance em câmera lenta`
    and the phone version, and with the example page.
