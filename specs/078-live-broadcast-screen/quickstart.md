# Quickstart: Validating the Live Game as a Broadcast

Run from `.worktrees/red-78`. Never start the dev servers; the owner runs `yarn dev` from this
worktree when the running game is checked.

## 1. Tests

```bash
yarn test:website
yarn test          # every workspace, before each commit
yarn typecheck && yarn lint && yarn prettier --check .
```

Each new part's test must fail with it taken back (FR-012); record the mutation in the task's
**Done** note.

## 2. Frames (no servers)

With the RED-77 harness (`replay-frame-harness` memory), render `LiveGameBroadcast`'s parts in jsdom
with a mid-game state (ATL at CHI, Q4 2:35, 1st & 10 at ATL 27, a 9-yard pass just run, a kickoff
before it), at 1280 and 390 px, dark and light. Shoot them next to the design's
`shots78/design-live-desktop.png` and `design-live-phone.png`:

| Check      | Expect                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------- |
| Order      | strip, scoreboard, field card, panels, week games, key legend                             |
| Scoreboard | boxes, nicknames, timeouts, ball and underline on ATL, 14 · Q4 2:35 1ST & 10 · 17         |
| Caption    | ATL chip, the pass's description, PAUSE, FAST SIM, FAST, the bar at the game's share      |
| Panels     | the two rows newest first with "+9" and "RET 30", ATL DRIVE 1 / 9 / 0:06, the four totals |
| 390 px     | no horizontal scroll, the scoreboard whole, the controls on their own line                |
| Light      | every text at 4.5:1 or more                                                               |
| End        | FINAL with the score on the field, the FINAL chip                                         |

## 3. In the running game (owner's ok first)

1. Open a game: the coin toss and kickoff windows over the new page; the strip reads the week.
2. Play at FAST: the caption follows each replay; the list lights the play on the field; the drive
   panel counts the drive and starts over when the ball changes hands; the totals move.
3. PAUSE pauses without the window; ESC opens the window; PLAY resumes; the speed button toggles FAST
   and DETAILED; FAST SIM asks and simulates the rest.
4. The last snap: FINAL on the field, then the summary.
5. SC-004: the drive panel and the totals against the play-by-play and the final summary.
6. A phone viewport (390 px) and the light theme, mid-game.
7. Never reload a game page after Final (RED-71).
