# Quickstart: Checking That a Speed Change Never Stops the Game

Run from the worktree root, `/Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-109`.
Never start or restart the dev server; the browser checks use the one already running.

## 1. Automated checks

The engine suites of this feature, each one plain and under `StrictMode`:

```bash
yarn workspace @endzone/website run test game/__tests__/mocks/snapCheckingServer/snapCheckingServer.test.ts
yarn workspace @endzone/website run test game/lib/gamePlay/useGameEngineSpeedChange.test.ts
yarn workspace @endzone/website run test game/lib/gamePlay/useGameEngineContinue.test.ts
yarn workspace @endzone/website run test game/lib/gamePlay/useGameEngineCeremonySpeed.test.ts
yarn workspace @endzone/website run test game/lib/gamePlay/executePlayAsync.test.ts
```

The existing engine suites the change touches:

```bash
yarn workspace @endzone/website run test game/lib/gamePlay/useGameEngine
yarn workspace @endzone/website run test game/hooks/useCoinTossCeremony game/hooks/useGameKeyboardShortcuts game/components/liveGameUi/broadcastFieldCard
```

Before the commit, the gates (constitution, Quality Gates):

```bash
yarn test:website
yarn typecheck
yarn lint
yarn lint:arch
yarn prettier --check .
```

## 2. Revert checks (FR-009, SC-002)

For each fix, revert only its hunk, run its test file, record the failing assertion in tasks.md,
then restore the fix and run it green again:

| Fix                                                                      | Revert                                                               | Expected failure                                                                                                                                                                                              |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Speed read at once (`setSimulationSpeed`)                                | Drop the `stateRef` write                                            | `useGameEngineSpeedChange.test.ts`: fast to detailed, the next play shows about 500 ms plus the replay after the change instead of 4000 ms plus the replay; detailed to fast, about 4000 ms instead of 500 ms |
| No wait before the plays start (`scheduleNextPlay`, `proceedToGamePlay`) | Drop the `isPlaying` / `ceremonyPhase` check                         | `useGameEngineCeremonySpeed.test.ts`: a `playSnap` request with snap 0 before the kickoff request; the kickoff then sent with a number a play used                                                            |
| PLAY during a 4th-down decision (`resumeGame`)                           | Drop the early return                                                | `useGameEngineContinue.test.ts`: the prompt cleared and `isPaused` false after PLAY, then the same 4th-down prompt again after the wait                                                                       |
| Try again after a failed read (`resyncRef`, `catchUpLiveGame`)           | Drop the re-read in `scheduleNextPlay`                               | `useGameEngineContinue.test.ts`: Try again sends the refused number again and the fake server records a second refusal                                                                                        |
| Try again waits once                                                     | Put the re-read back at the start of the next `executePlayAsync` run | `useGameEngineContinue.test.ts`: at detailed the next play comes 9200 ms after Try again instead of 5200 ms                                                                                                   |
| A pause during Try again's read stands (`catchUpLiveGame`)               | Force `isPaused: false` after the read                               | `useGameEngineContinue.test.ts`: the game is unpaused after the read                                                                                                                                          |
| A speed change keeps the wait's start (`setSimulationSpeed`, `waitRef`)  | Call `scheduleNextPlay()` with no start                              | `useGameEngineSpeedChange.test.ts`: the waits run from the switch, and switching every 400 ms shows no play                                                                                                   |

## 3. The browser check (Orca browser, the running dev server)

Run by the `browser-qa` agent in the Orca browser so the owner can watch. Use literal commands, no
shell variables.

### Before starting

1. Find the dev server and the folder it serves:
   `lsof -iTCP -sTCP:LISTEN -n -P | grep node`, then `lsof -a -p <pid> -d cwd` for each Next
   process. The check needs the server that serves this worktree
   (`.../endzone-simulator/.worktrees/red-109`). If none does, stop and report it; do not start one.
2. The local database must be up (`supabase status` answers) and the game's flag on. If the game
   sends you to `/maintenance`:
   `psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "update feature_flags set enabled = true where key = 'game'"`
   (the local `DATABASE_URL` from `.env.development.local`; wait 15 s for the site's cache).
3. Sign in at `http://localhost:<port>/play/login` with the local account
   (`LOCAL_ACCOUNT_EMAIL` / `LOCAL_ACCOUNT_PASSWORD` from `.env.development.local`).
4. From the Central, open this week's live game. Keep the browser console open and filtered on
   `[GamePlay]`; note any `stale`, failed play or `Could not read the live game` line.

For each scenario record: passed or failed, what the screen showed (PLAY / PAUSE, banner, pause
screen, toast), and a screenshot when something looks wrong.

### Scenarios

| #   | Story | Steps                                                                                                                           | Expected                                                                                                                               |
| --- | ----- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | US3   | Right as the game opens, during the coin toss, click the speed button to DETAILED                                               | The toss and the kickoff run as usual; no play before the kickoff; the first play comes about 4 s plus the kickoff's replay after it   |
| B2  | US1   | At FAST, between two plays, switch to DETAILED                                                                                  | The game keeps going; the next play comes about 4 s plus the replay later; button stays PAUSE                                          |
| B3  | US1   | At DETAILED, switch to FAST between two plays                                                                                   | The game keeps going; plays come quicker at once                                                                                       |
| B4  | US1   | Switch while a play runs on the field (both directions); note whether the field looks frozen on the line-up (Finding 2)         | The game keeps going; record what the field did                                                                                        |
| B5  | US1   | Right after a touchdown, a field goal or a punt, switch (both directions)                                                       | The game keeps going                                                                                                                   |
| B6  | US1   | Click the field's Replay, switch during it                                                                                      | The next snap waits for the Replay, then the new speed's delay; the game keeps going                                                   |
| B7  | US1   | Click the speed button five times quickly                                                                                       | The game keeps going at the last speed shown; no banner                                                                                |
| B8  | US2   | PAUSE, switch the speed, wait 10 s, then PLAY                                                                                   | Nothing moves while paused; after PLAY the game resumes at the new speed. Record how long the first play takes at DETAILED (Finding 3) |
| B9  | US2   | On a 4th down of your team (pause screen opens), switch the speed, then decide                                                  | The call is played, then the game goes on at the new speed                                                                             |
| B10 | US2   | On a 4th down, close the pause screen and click PLAY (and press Space)                                                          | The button stays PLAY, the decision stays on screen (toast), nothing is played until you decide                                        |
| B11 | US2   | Open the same game in a second tab, play a few snaps there, pause it, come back to the first tab and let it run (or click PLAY) | The first tab stops, shows the game where the second tab left it, paused, button PLAY; PLAY resumes from there with no banner          |
| B12 | Edge  | Click the speed button, then press Space twice, then Enter                                                                      | Space only pauses and resumes; Enter changes the speed; the game keeps going                                                           |
| B13 | Edge  | Click FAST SIM, then Keep playing                                                                                               | The question covers the speed button; Keep playing resumes at the speed in force                                                       |
| B14 | Edge  | Switch on the play that ends a quarter and on the one that ends the half                                                        | The next quarter starts; the game goes on                                                                                              |
| B15 | Edge  | If a playoff game of another coach can be watched, switch its speed while watching                                              | Same as B2 and B3                                                                                                                      |

Scenarios the browser cannot provoke on demand (a failed play, a failed read after a refused snap)
are covered by the tests in §1; note them as such.

## 4. The production build (FR-008, SC-001) — needs the owner's go-ahead

The dev server runs React's strict mode; the production build does not. This step builds and
serves a second copy of the site, so it runs only when the owner says so:

```bash
yarn workspace @endzone/website run build
yarn workspace @endzone/website run start -p 3100
```

Then repeat B2, B3, B5, B8 and B10 at `http://localhost:3100/play` and stop the server afterwards.
Without the go-ahead, record that the strict and plain runs of the engine suites stand in for it.

## Result

Recorded in tasks.md, with each Finding of the spec marked fixed (with its test) or shown not to
stall the game (with its test or browser scenario).
