# Quickstart: Guided First Game

Run from `.worktrees/red-129`. A new worktree needs `yarn install` and a copy of `.env` and
`.env.development.local` from the main checkout. Never start the site's dev server (`CLAUDE.md`).
Find the running one with `lsof -iTCP -sTCP:LISTEN` and the folder it serves with
`lsof -a -p <pid> -d cwd`. Section 3 needs it to serve this worktree; if it does not, stop and tell
the owner. Test only against the local Supabase (database on port 54422, Studio on 54423).

## 1. Automated

```bash
# Schema and migration (generated, the UPDATE appended by hand, then applied locally)
yarn workspace @endzone/tools run db:generate --name guided_first_game
yarn workspace @endzone/tools run db:check-migrations
yarn db:reset

# The migration marks existing accounts done and new ones start due
yarn workspace @endzone/tools run test src/db/guidedGameMigration.test.ts

# Server: the page reads the state; the two actions write it (server project, PGlite)
yarn workspace @endzone/website run test game/server/data/games/getGamePage.test.ts game/server/actions/me/finishGuidedGame.test.ts game/server/actions/me/replayGuidedGame.test.ts

# The held start, the ceremony and the keys
yarn workspace @endzone/website run test game/lib/gamePlay/useGameEngineHeldStart.test.ts game/hooks/useCoinTossCeremony game/hooks/useGameKeyboardShortcuts

# The trail: placement, overlay, hook, screen tests
yarn workspace @endzone/website run test game/components/guidedGame game/hooks/useGuidedFirstGame game/hooks/useGuidedTarget game/hooks/useGuidedGameKeys game/screens/liveGameScreen

# Help and the account menu
yarn workspace @endzone/website run test game/components/help game/screens/helpScreen game/components/gameShell

# Catalog, events and dashboards (existingDashboards.test.ts must pass with its snapshot untouched)
yarn workspace @endzone/website run test lib/analytics

# Before the commit (constitution II and the quality gates)
yarn workspace @endzone/website run test
yarn workspace @endzone/tools run test
yarn workspace @endzone/database run test
yarn typecheck
yarn lint
yarn prettier --check .
```

`yarn test` across all workspaces is the final gate (the pre-push hook runs it).

## 2. Revert check (constitution II)

Break each behaviour in the source, run its command from section 1, see the named test fail with
the symptom, restore it and see the test pass. Record each failing test name in the pull request.

| Behaviour removed                                                      | Test that must fail                                                                                                   |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `{ held: true }` ignored (the engine schedules the first snap anyway)  | `useGameEngineHeldStart.test.ts`: no `playSnap` while held; `liveGameScreenGuidedGame.test.tsx`: no snap under step 1 |
| the ceremony does not pass `holdFirstSnap`                             | `useCoinTossCeremony.test.ts`; `liveGameScreenGuidedGame.test.tsx`                                                    |
| `resumeGame()` not called on close                                     | `liveGameScreenGuidedGame.test.tsx`: Jogar and Pular each lead to snap 1                                              |
| `resumeGame()` called for a reopened game                              | `liveGameScreenGuidedGame.test.tsx`: a reopened game stays paused after Jogar                                         |
| the `guideOpen` early return dropped from `gameKeyDownHandler`         | `useGameKeyboardShortcuts.test.ts`; `liveGameScreenGuidedGame.test.tsx`: Space under the trail                        |
| ESC not bound to Pular                                                 | `guidedGameOverlay.test.tsx`; `liveGameScreenGuidedGame.test.tsx` ESC case                                            |
| `scrollIntoView` not called                                            | `guidedGameOverlay.test.tsx`: each step scrolls its element into view                                                 |
| the card not clamped to the viewport                                   | `cardPlacement.test.ts`: 360 × 640 and 430 × 932 cases                                                                |
| a missing target throws or hides the card                              | `guidedGameOverlay.test.tsx`: centred card, Próximo goes on                                                           |
| the close waits on the save, or a failed save stops the game           | `liveGameScreenGuidedGame.test.tsx`: failed save, rejected save                                                       |
| `finishGuidedGame` writes nothing, or writes another account           | `finishGuidedGame.test.ts`                                                                                            |
| `getGamePage` returns a constant instead of the account's state        | `getGamePage.test.ts`; `liveGameScreenGuidedGameRepeat.test.tsx`: a done account sees no trail                        |
| the trail shows on a finished or watched game                          | `liveGameScreenGuidedGameRepeat.test.tsx`                                                                             |
| the migration's `UPDATE` removed                                       | `guidedGameMigration.test.ts`: an account made before the migration is `done`                                         |
| the column default changed to `done`                                   | `guidedGameMigration.test.ts`: an account made after it is `due`                                                      |
| `replayGuidedGame` sets `replay` on a `due` account, or touches others | `replayGuidedGame.test.ts`                                                                                            |
| the Help card ignores a failure                                        | `guidedGameReplayCard.test.tsx`: error line, Rever enabled                                                            |
| the menu's Help item or its feature dropped                            | `accountMenu.test.tsx`                                                                                                |
| `tutorial_step_completed` sent twice after Voltar                      | `useGuidedFirstGame.test.ts`                                                                                          |
| `replay` always `false`                                                | `useGuidedFirstGame.test.ts`: a `replay` showing sends `replay: true`                                                 |
| an event's `offDashboard` kept, or a chart dropped                     | `catalogCoverage.test.ts`; `tutorialEvents.test.ts`; `retentionFunnelDashboard.test.ts`                               |

## 3. Manual, in the Orca browser (the owner watches)

Literal addresses; the site's port is 3000 unless `lsof` says otherwise. After `yarn db:reset`, the
local account is created after the migrations, so it starts `due`. Open the game for the local
account:

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "update feature_flags set enabled = true where key = 'game'"
```

Restart of the dev server after `yarn db:reset` is the owner's (`CLAUDE.md`). Open PostHog's debug
output in the console (`posthog.debug()`), when the local key is set.

1. **The trail, desktop (1280 wide).** Sign in at `http://localhost:3000/play/login`, pick a team
   if asked, open `http://localhost:3000/play/dashboard` and start this week's live game. After the
   coin toss and the kickoff, the game holds: step "1 de 4", "O snap", lights PLAY; nothing runs
   under it (the clock and the caption do not move). Compare with the board "Partida guiada · 1 O
   snap". Press Space and F: nothing happens. Próximo three times: the caption, the down and
   distance, the speed button, each compared with its board. Voltar once and Próximo again. Jogar:
   the trail closes and the first snap runs by itself. Screenshot each step.
2. **No repeat.** Back to `http://localhost:3000/play/dashboard`, open the next live game (or
   reload the current one at `http://localhost:3000/play/game/<gameId>`): no trail. In Studio
   (`http://localhost:54423`), table `users`: `guided_game` is `done`.
3. **Pular and ESC.** Set the account due again:

   ```bash
   psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "update users set guided_game = 'due'"
   ```

   Open a live game, Próximo once, Pular on step 2: the trail closes, the game runs, `guided_game`
   is `done`. Repeat the command, open a live game and press ESC on step 1: same result, and the
   pause menu does not open.

4. **Leave in the middle.** Repeat the command, open a live game, Próximo once, then go back with
   the browser's back button. Open the live game again: the trail starts at "1 de 4".
5. **Phone (390 × 844, then 360 × 640).** In Orca's device toolbar, repeat step 1 after the
   command: each lit element is scrolled into view, the whole card and Pular are on screen on
   every step, the buttons are easy to tap. Compare with the phone boards. Screenshot each step.
6. **Help and Rever.** Open the account menu in the header: "Help" sits between Profile and What's
   new (board "Menu da conta · Help", phone). Follow it to `http://localhost:3000/play/help`: the
   card "Primeira partida guiada" sits above the Quick Start Guide. Rever: the green line
   "Pronto. As dicas aparecem no seu próximo jogo ao vivo." and Rever disabled (board "Ajuda ·
   Rever, depois do clique"). `guided_game` is `replay`. Open a live game: the trail appears; the
   debug log shows `tutorial_shown` with `replay: true`.
7. **Rever failing.** Reload `http://localhost:3000/play/help`, set the browser offline (DevTools,
   Network, "Offline"), tap Rever: "Não deu certo. Tente de novo." and Rever still enabled. Back
   online, Rever works. (Do not stop the database: the main checkout shares it. When Orca's
   browser has no offline switch, record that; `guidedGameReplayCard.test.tsx` covers the path.)
8. **Removed.** `http://localhost:3000/play/profile` has no "Tutorial" section. The roster and
   franchise screens look as before.
9. **Events (when the local PostHog key is set).** A finished showing logs one `tutorial_shown`
   and four `tutorial_step_completed` (`step_number` 1 to 4, `steps_total: 4`, `replay: false`); a
   showing skipped on step 3 logs two completions and one `tutorial_skipped` with `step_number: 3`.

Record every deviation from the boards as intentional (with the line of `contracts/copy.md` or
plan.md that explains it) or as a gap to fix.

## 4. After the merge

`/finish-issue RED-129` runs `/sync-dashboards`. In Redzone's PostHog, open
"Redzone · Funil de retenção" and check that the three new charts ("Primeira partida guiada: até
onde vão", "Onde pulam a trilha", "Da trilha ao jogo terminado") answer with data or an empty
state, never an error, and that the five older charts are unchanged. In the engagement dashboard,
the features chart lists `header.help_link` and `help.guided_game_replay` once they are used.
