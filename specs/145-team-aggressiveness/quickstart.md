# Quickstart: Team Aggressiveness, the Coach's Choice, and the ESC Menu

Run it after the build (`tasks.md` T068). Never start the dev server: it is already running at `http://localhost:3000`, the game under `/play`.

## Before you start

1. PR #1 is merged and this branch is rebased on `main` (tasks T001, T002). The engine release is published and the dependency is bumped (T004, T019). `yarn install` has run with `GITHUB_PACKAGES_TOKEN` set.
2. The local Supabase is up and the game flag is on for local work: `psql "$DATABASE_URL" -c "update feature_flags set enabled = true where key = 'game'"` (every `yarn db:reset` turns it off again). After a `yarn db:reset`, restart the site's dev server yourself (the owner manages it).
3. You are signed in at `localhost:3000/play` with the local account, with a franchise, in a season with a game this week.

## Automated checks

From the repository root:

```bash
# the rule, the engine call, the stored choice (league)
yarn workspace @endzone/league run test src/services/teamAggressiveness
yarn workspace @endzone/league run test src/services/backgroundGameSimulation
yarn workspace @endzone/league run test src/services/instantGame

# the action, the client state, the scoreboard, the menu, the events (website)
yarn workspace @endzone/website run vitest run game/server/actions/games
yarn workspace @endzone/website run vitest run game/lib/gamePlay
yarn workspace @endzone/website run vitest run game/hooks
yarn workspace @endzone/website run vitest run game/components/liveGameUi
yarn workspace @endzone/website run vitest run lib/analytics

# the full gate before a PR
yarn test
yarn typecheck
yarn lint
yarn prettier --check .
git diff --stat origin/main -- packages/league/src/services/backgroundGameSimulation/__snapshots__
```

Expected: everything green. The last command must show only the new `seededLiveGame.automatic.week.json`; the two old snapshot files have no diff (FR-033). `catalogCoverage.test.ts` and `noRawCapture.test.ts` pass.

## Manual steps in Orca's browser

Open `http://localhost:3000/play` in Orca's browser so the walk-through can be watched. Compare each screen with the three artboards on the "Redzone Boss Admin" canvas (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz): `PauseMenuRed145`, `PauseMenuRed145Phone`, `ScoreboardAggressivenessRed145`. Do the walk twice: desktop at 1440 x 900, then a phone at 390 x 844 and 360 x 800; and in each, in the light and the dark theme.

### 1. The scoreboard shows each team's level (story 2, FR-021, FR-023)

1. Open this week's game and start it past the coin toss and the opening kickoff.
2. Expected: each team has a chip with three bars and its level in Portuguese beside the team (the starting point, usually Equilibrado, may differ by roster). No lock yet. On the phone the level sits in the strip under the bar and the score and clock stay in the bar.
3. Reload the page. Expected: the same levels show before the first new snap.

### 2. The menu opens and looks like the live screen (story 3)

1. Press ESC (desktop). Expected: the game pauses; the menu opens in the broadcast look with the title `Pausa`, the `IA decide` switch and the `Agressividade` control above the tabs, the tabs `Jogadas`, `Estatísticas`, `Decisões`, the status line `Agora: <nível>`, and the footer `ESC para voltar ao jogo`. Compare with `PauseMenuRed145`.
2. Click each tab. Expected: the play-by-play, the statistics and the (empty) decisions keep today's content; only the window is Portuguese.
3. Press ESC again and click outside. Expected: it closes and the game resumes each time.
4. On the phone, tap `MENU` in the live controls. Expected: the same menu opens and fits 360 px wide in both themes; the four choices are a 2 x 2 grid; targets are comfortable. Compare with `PauseMenuRed145Phone`.

### 3. Fix a level (story 2, FR-017, FR-018)

1. Open the menu and pick `Agressivo`. Expected: the choice turns red, `Agora: Agressivo`; close the menu: the player's team shows `Agressivo` with the lock tag; the opponent's chip has no lock and the menu offers no control for it.
2. If the note `Vale a partir da próxima jogada` shows, the next play was already called; the play after it uses the new level.
3. Let some plays run. Expected: the plays are called with the aggressive mix (more passes); the level stays when the score changes.
4. Reload. Expected: still `Agressivo` with the lock.
5. Use `Sim to end` (FAST SIM) on a fresh game with a fixed level. Expected: the game finishes; the level shown in the end is the fixed one.
6. Pick `Automático`. Expected: the lock goes away and the level follows the score again.

### 4. The level changes by itself and says so once (FR-007, FR-022)

1. Play on Automático until a team trails by 9 or more in the 4th quarter (or use a game close to the end; fast speed shortens the wait).
2. Expected: the trailing team's chip moves to Agressivo, and the notice `<SIGLA> passou para Agressivo (modo Automático)` shows once under the scoreboard and leaves after 5 seconds. It does not come back on the next play.
3. The leader moves to Conservador with the same kind of notice.

### 5. The client's auto-punt follows the level (FR-015, scenario 8)

1. With the player's team on its own side past midfield on 4th and 8: on Conservador or Equilibrado the team punts by itself, as today.
2. On Agressivo the 4th-down prompt shows in the menu on `Decisões`; with `IA decide` on, the server decides instead and nothing is punted by the client.

### 6. Refusals (FR-019)

1. Finish a game, then try to change the level from a second window of the same game: the control says `O jogo já terminou.` and the old level stays.
2. Before the kickoff (during the coin toss) the control is disabled with `Disponível depois do pontapé inicial`.

### 7. Measurement (SC-007)

With `NEXT_PUBLIC_POSTHOG_KEY` unset nothing is sent; in the tests the events are read from the mocks. After the merge and `/sync-dashboards`, the three charts `Menu de pausa abertos`, `Agressividade escolhida pelo técnico` and `Jogadas por nível de agressividade` answer in Redzone's PostHog.

## Record

For each step write pass or fail and attach a screenshot next to its artboard (desktop dark, desktop light, phone light, phone dark). A step that differs from a board is either an entry in plan.md's Artboard fidelity with its reason, or a fix.
