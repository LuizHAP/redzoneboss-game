# Quickstart: Players on the live field for kicks

Run against the local Supabase only. Prerequisites: `yarn db:start`, the game flag on (see
`CLAUDE.md`), a career started, the site already running at `localhost:3000` (never started by an
agent).

## Automated

```bash
yarn workspace @endzone/league run test src/domains/playSketch src/services/backgroundGameSimulation src/services/watchGame
yarn test:website
yarn test          # the full suite of every touched workspace
yarn typecheck && yarn lint && yarn prettier --check .
```

Expected: green. The seeded game files in
`packages/league/src/services/backgroundGameSimulation/__snapshots__/` are unchanged (SC-002); the
only snapshot that changes is the engagement dashboard's
(`packages/website/lib/analytics/dashboards/__snapshots__/existingDashboards.test.ts.snap`), for the
new chart.

## By hand (Orca browser)

Set Detailed first (the line-up shows in full), then Fast. Reach each kick from a live game
(`/play/game/<id>`): punt and field goal with the 4th-down buttons, the extra point and the kickoff
after a touchdown, the opening kickoff after the coin toss.

1. **Punt, returned**: both units line up (punt unit with the snapper, punter behind, two gunners wide;
   return unit with a returner deep), the ball flies, the returner catches and runs, and is brought
   down on the line the narration and the `RET` badge give. The next snap starts there. The punter's
   number and surname are labelled, then the returner's.
2. **Punt, fair catch and touchback**: the fair catch is a placed punt from midfield or beyond; the
   returner catches where the ball lands and stands, which can be inside the 10. A touchback: the ball
   reaches the end zone, no one fields it, the receiving team starts at its 20.
3. **Punt returned for a touchdown**: the returner runs to the end zone with today's touchdown effects,
   then the extra point and the kickoff.
4. **Field goal**: snapper, holder (the punter) and kicker with the protection against the block unit.
   Good: the ball passes between the uprights. No good: outside the upright on the side the narration
   gives. Blocked: a rusher reaches the ball at the line, no return, the next snap on the line the
   engine gave. To see each variant faster, use 4th down from the 20 to the 45 repeatedly.
5. **Extra point**: after a touchdown the unit lines up at the 15 and the ball goes through, wide, or is
   blocked. The kicker labelled is the one the narration names.
6. **Kickoff after a score, after a safety, to open the second half, and the opening kickoff**: the
   kicker at his 35, the other ten kickers across the field, the return unit set with the returner(s)
   deep; the ball flies; a return ends on the line of the first snap; a touchback leaves the ball in
   the end zone. A kickoff that opens the third quarter is drawn on the side that quarter uses.
7. **Hover**: any of the 22 shows number, name, position, rating and team (tap on a phone). A blocker
   on a block and the tackler on a return are not labelled by name text on the field, though hover works.
8. **Replay**: after a punt press Replay: the same punt runs again from the line-up and slow motion
   runs it slower; the score and the play-by-play do not move; the next snap waits. After a touchdown
   with its extra point and kickoff, press Replay: it replays the touchdown snap, not the kickoff. Before
   any snap with players (right after the opening kickoff), Replay is unavailable.
9. **Speeds**: at Fast a kick starts at the snap and the wait after a touchdown feels as before; at
   Detailed the try and the kickoff each show the full line-up (about 4 s each); at Instant and during
   Sim to End nothing animates.
10. **Phone and theme**: 390 px wide and the light theme: all 22 players visible, no horizontal scroll;
    with reduced motion on, kicks jump to their end frame.
11. **Missing sketch**: reload the game page, open the bracket's watched game: older kicks show today's
    ball-only scene with no players.
12. **Compare with the artboards** `Live · Kickoff com jogadores`, `Live · Punt com jogadores`,
    `Live · Field goal com jogadores` and the phone artboard `Live · Punt com jogadores, celular, tema claro (RED-111)` on the canvas's Carreira page, and with
    RED-21's `Live · Campo com jogadores` for the look.
13. **Analytics**: nothing is sent locally without `NEXT_PUBLIC_POSTHOG_KEY`; the `play_type` of
    `live_play_replayed` (`punt` after a punt) is proven by the Vitest test on `useSketchReplay`.

Record pass or fail per step, with a screenshot of each kick type, in the pull request's "How it was
tested".
