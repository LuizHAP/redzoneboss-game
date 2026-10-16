# Quickstart: Validating Every Snap on the Field, and Who Has the Ball

Run from `.worktrees/red-77`. Never start the dev servers: the owner runs `yarn dev` from this
worktree when the running game is checked (one stack at a time, see `CLAUDE.md`).

## 1. Tests

```bash
yarn workspace @endzone/backend run test src/simulation/playGenerator/specialTeams
yarn workspace @endzone/backend run test src/services/backgroundGameSimulation
yarn test:website
yarn test        # every workspace, before each commit
yarn typecheck && yarn lint && yarn prettier --check .
```

Each new behavior's test must fail with its change taken back (FR-008); record the mutation and the
failing test in the task's **Done** note.

## 2. Server data (contracts/live-play-paths.md)

- Whole games through the live endpoint (`playPath.integration.test.ts`, extended): every extra point
  carries a kick 78 → 110, with a side when missed; every good two-point try a ground 98 → 100; the
  opening kickoff a path from the 35; seeded games end with the same scores as before the PAT change.

## 3. Visual harness (no servers)

A harness like RED-74's (a scratchpad script, not committed: jsdom render of `ReplayStage` at a fixed
clock → the tailwind css → headless Chromium) shoots replay frames. Shoot, at 1200 px and 390 px,
next to the design's frames (`Live Game` script, `Field Replay` 1b–1h, 1y):

| Scenario                        | Expect                                                                                                                            |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 9-yard pass, no highlight       | air + run after catch, catch dot, `ATL +9 YARDS` in ATL's color, stop ≤ 900 ms                                                    |
| 4-yard run for a first down     | run cut, `ATL +4 · FIRST DOWN`                                                                                                    |
| Incomplete pass                 | arc to the target, X, two dotted hops, ball at 65%, `INCOMPLETE` neutral                                                          |
| Sack on 2nd down                | star in the defense's color, `SACK · ATL −7` in the defense's color                                                               |
| Punt returned 7                 | kick arc, ring switches to the returner at the catch, `PIT RET 7`                                                                 |
| Kickoff returned 30             | `ATL RET 30 · OWN 27`; kickoff touchback: dashed rest ring, `TOUCHBACK`                                                           |
| Extra point good / wide left    | field goal look, shorter flight, `XP GOOD` / `XP NO GOOD · WIDE LEFT`                                                             |
| Interception                    | ring in the offense's color until the pick, the defense's after                                                                   |
| Rest after any play             | resting ball at the next line, ring in the next offense's color, arrow toward the end zone it attacks; swapped in an even quarter |
| Dark team (e.g. a navy primary) | ring and arrow in its second color                                                                                                |
| Reduced motion                  | the routine replay's last frame at once                                                                                           |

## 4. In the running game (owner's ok first)

Flag on (`update feature_flags set enabled = true where key = 'game'`), sign in with the env account
(`live-game-validation` memory: headless playwright-cli, fetch recorder in `window.__plays`).

1. Start a game at "fast". Every snap draws on the field; routine plays go by in about 1.2 s with a
   badge; highlights keep their 2.8 s and big word (US1).
2. After a touchdown: the touchdown, then `XP GOOD`, then the kickoff with its badge (US1-5, US1-4).
3. A punt and a kickoff: the arc, the return, the ring switching at the catch (US3-2, US3-3).
4. Between snaps: ring and arrow on the ball, flipping at each quarter (US2, SC-003).
5. SC-002: from `window.__plays`, the time from the first to the last `/play` request of a whole game
   at "fast", against the same count of snaps × the old pace; the difference is ≤ ~3 minutes.
6. Pause before the end (never reload a game page after Final, RED-71).

Record each scenario pass/fail with a screenshot in the T-task's **Done** note.
