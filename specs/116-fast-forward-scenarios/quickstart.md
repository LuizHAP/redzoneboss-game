# Quickstart: Fast-Forward a Test Career to a Scenario

## Automated

From the worktree root (`/Users/luiz/Documents/Projetos/Pessoal/endzone-simulator/.worktrees/red-116`):

```bash
yarn workspace @endzone/league run test src/services/backgroundGameSimulation/snapSeed src/services/backgroundGameSimulation/liveGameStore src/services/backgroundGameSimulation/steer
yarn workspace @endzone/league run test src/services/fastForward
yarn workspace @endzone/website run test admin/server/actions/careers admin/screens/careerFastForwardScreen admin/lib
yarn workspace @endzone/league run test src/services/backgroundGameSimulation/seededLiveGame.test.ts src/services/job/jobSecurity.simulation.test.ts src/services/news/seasonNews.simulation.test.ts
yarn test
yarn typecheck
yarn lint
yarn prettier --check .
```

Expected:

- all green;
- `git status` shows no changed snapshot under
  `packages/league/src/services/backgroundGameSimulation/__snapshots__/` (SC-003);
- the run tests print each step's time and the run's attempts, every step well under 100 s on
  PGlite (SC-004);
- the six `*Run.test.ts` files each reach their scenarios (SC-001).

## Manual, in the Orca browser

Prerequisites:

- the local Supabase is up and `yarn db:reset` was run (the local account is an admin);
- the game flag is on:
  `psql "postgresql://postgres:postgres@127.0.0.1:54422/postgres" -c "update feature_flags set enabled = true where key = 'game'"`
  (use the `DATABASE_URL` of `.env.development.local` if it differs);
- the owner's `yarn dev` is running for this worktree. Its address is the one `yarn dev` printed;
  `lsof -iTCP -sTCP:LISTEN` lists the ports. The steps say `localhost:3000`; use that address.

Open each page below in the Orca browser, signed in as the local account.

1. **A test career.** Open `http://localhost:3000/play/franchise` and start a career. Open
   `http://localhost:3000/admin/careers`, then the career. Expect "Parar em" with the calendar
   choices under "Calendário" and a "Cenário" group: "Vivo em", "Eliminado em" (each with Wild Card,
   Divisional, Final de conferência, Super Bowl), "Campeão", "Demitido", and the help line. Compare
   with the board "Carreira · avanço com cenário (RED-116)".
2. **Eliminated in the Wild Card.** Pick "Eliminado em" + "Wild Card". Next to "Avançar": "Vai parar
   logo depois da rodada Wild Card." Click "Avançar". Expect weeks listed one by one, some with
   "resultado escolhido", then "Chegou ao alvo" and "Cenário alcançado: eliminado na rodada Wild
   Card. N jogos do time tiveram o resultado escolhido." Compare with "Carreira · cenário
   alcançado".
3. **What the game shows.** Open `http://localhost:3000/play/dashboard`: the season is in the
   playoffs, the team out after the Wild Card. Open the bracket: the team's seed is 2 to 7 and it
   lost its Wild Card game. Open a game marked "resultado escolhido" from the schedule: full
   play-by-play and box score, points matching the final score.
4. **Refused before the run.** Back on the admin page, pick "Campeão" and click "Avançar". Expect
   "Este cenário não é possível: o time foi eliminado nos playoffs de 2026 (Wild Card, semana N). A
   carreira está em …" and no week played. Compare with "Carreira · cenário fora de alcance" (A).
5. **A fresh career.** In the Central's admin panel (`http://localhost:3000/play/dashboard`), restart
   the career (RED-134), and start a new one.
6. **Champion.** On the new career, pick "Campeão" and run. Expect the run to end with "Cenário
   alcançado: campeão." In the game, the season is over and the team is the champion.
7. **Fired.** Restart the career again (step 5). Pick "Demitido" and run. Expect the run to stop at
   the week of the dismissal (week 7 at the earliest) with "Cenário alcançado: técnico demitido."
   Open `http://localhost:3000/play`: the game sends the owner to the fired screen, with the offers.
8. **A player's career.** Sign up a second account in another Orca browser profile or a private
   window and start a career. As the admin, open that career in `/admin/careers`. Expect only the
   calendar choices and the line "Cenários (vivo, eliminado, campeão, demitido) só existem em
   carreiras de teste, de contas admin. Esta carreira é de um jogador." Compare with "…, carreira de
   jogador".
9. **Stopping.** On a test career, start "Vivo em" + "Super Bowl" and click "Parar" after a few
   weeks. Expect "Parado", the career free in the game, and no game in progress in the Central.
10. **The event.** In PostHog's event list (local key set) or the server log, each run left one
    `admin_career_fast_forwarded` with `target: scenario`, its `scenario`, `steered_games`,
    `attempts` and `outcome`.
