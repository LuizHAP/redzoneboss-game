# Quickstart: Week recap after advancing

Run against the local stack (the owner's `yarn dev` from `.worktrees/red-10`, local Supabase, the
`game` flag on). A fresh career starts at week 1 of 2026 (16 weeks of games, no byes); a bye week
exists only from the second season on (the generated schedule).

## 1. From the Central (US1)

A live game that ends closes its week by itself, so the Central's Advance shows only on a bye or
in the playoffs; scenario 3 covers it in the playoffs.

1. Sign in, open the Central, play week 1's game to the end with FAST SIM and press continue on the
   final screen. Expect the Central with the "Week 1 final" recap (scenario 2 below); close it.
2. Play week 2 the same way and leave the game page without its continue: the Central shows week 3
   and no recap.
3. Type `/play/dashboard?recap=2`: "Week 2 final", the team's line first with W/L/T, the score with
   the team's points first, vs/@ and the opponent; then 15 other games, each "Final" with its score.
4. Compare with the database:
   `select home_team_id, away_team_id, home_score, away_score, status from games where season_id = '<career season>' and week = 2;`
   Every score in the dialog matches its row.
5. Press CONTINUE: the dialog closes and the address has no `recap`. Reload: no dialog.
6. Type `?recap=1`, `?recap=3`, `?recap=9`, `?recap=x`: no dialog, no error.

## 2. After a live game (US2)

1. Play the week's game to the end and press continue on the final screen.
2. Expect the Central with the recap of that week, the team's line with the live game's final
   score; the address carries `recap=N&from=game` until CONTINUE.
3. Open that finished game again from the schedule and press continue: the Central opens with no
   recap.

## 3. Playoffs (US3)

1. Bring a career to the playoffs (the admin fast-forward of RED-96, target "end of the regular
   season").
2. Advance each round from the Central (or play the team's game): expect "Wild Card final",
   "Divisional final", "Conference final", "Super Bowl final", each with that round's games.
3. A top seed in the Wild Card round sees "First-round bye"; a team out sees "Out of the playoffs";
   a team knocked out earlier sees "Eliminated".
4. A team out of the playoffs that presses Simulate rest or Watch sees no recap.
5. After "Super Bowl final", CONTINUE shows the season's honors as before.

## 4. Phone width and themes

At 400 px wide, in light and dark: the team's line is visible without scrolling with the
opponent's nickname, the games scroll inside the dialog, CONTINUE stays reachable.

## 5. Measurement

With `NEXT_PUBLIC_POSTHOG_KEY` unset nothing is sent; the tests read the call. With it set, one
`week_recap_viewed` per recap opened, with `via` `card` or `live_game`.
