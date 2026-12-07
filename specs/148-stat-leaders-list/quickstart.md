# Quickstart: Standings Players Tab, Scrollable Leaders, Pinned Row, Photo and Logo

Run it after the build (`tasks.md` T036). Never start the dev server: it is already running at
`http://localhost:3000`, the game under `/play`.

## Before you start

1. `yarn install` has run in this worktree, with a copy of `.env` and `.env.development.local`.
2. The local Supabase is up and the game flag is on: `psql "$DATABASE_URL" -c "update feature_flags set enabled = true where key = 'game'"` (every `yarn db:reset` turns it off again; restart the site's dev server yourself after one).
3. You are signed in at `localhost:3000/play` with the local account, with a franchise. The local league has no played games, so stats need games: play or fast-forward a few weeks first (step 1 of the manual part), or run `yarn db:demo-league` for the fictional league (`yarn db:reset` brings the real one back).

## Automated checks

From the repository root:

```bash
# the category map, the read, the stats rule, the two-path equality (league)
yarn workspace @endzone/league run test src/domains/playerPage
yarn workspace @endzone/league run test src/services/statLeaders
yarn workspace @endzone/league run test src/services/playerStatsTracker
yarn workspace @endzone/league run test src/services/stats
yarn workspace @endzone/league run test src/services/gameFinalization

# the read, the address, the hook, the row, the list, the block (website)
yarn workspace @endzone/website run vitest run game/server/data/stats game/server/data/standings game/server/careerIsolation.test.ts
yarn workspace @endzone/website run vitest run game/navigation
yarn workspace @endzone/website run vitest run game/hooks/useRowOutOfView
yarn workspace @endzone/website run vitest run game/components/roster/playerPhoto
yarn workspace @endzone/website run vitest run game/components/standings game/screens/standingsScreen

# the full gate before a PR
yarn test
yarn typecheck
yarn lint
yarn prettier --check .
```

Expected: everything green. `catalogCoverage.test.ts` and `noRawCapture.test.ts` pass untouched (no analytics
change). `git diff --stat origin/main -- packages/league/src/services/backgroundGameSimulation/__snapshots__`
shows nothing (the live loop does not change).

The comparison of the two paths (research.md R1) is not part of the suite; its reproduction command is in
that section.

## Manual steps in Orca's browser

Open `http://localhost:3000/play/standings?tab=players` in Orca's browser so the walk-through can be
watched. Compare each state with the three artboards on the "Redzone Boss Admin" canvas
(https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page Carreira: `PlayersScrollRed148` (pinned),
`PlayersScrollRed148Inline` (in place), `PlayersScrollRed148Phone` (390 px, light). Do the walk at 1440 x 900
and 1280 x 800, then 390 x 844 and 360 x 800, in the dark and the light theme.

1. **Stats exist.** Play or fast-forward at least three weeks so the league has stats (the coach plays his
   own game; the rest of the week plays through the same loop).
2. **Full list.** Passing Yards is the default. Check the box scrolls on its own, the page does not grow, and
   the last row is a player with the fewest yards. The header says "All players this season". Scroll to the
   end: one row of empty space sits under the last player.
3. **Pinned.** With the coach's quarterback below the visible rows, his row is on the bar at the bottom of the
   box, highlighted, with the "Your player" chip, his rank, value and per game. Scroll down: when his place
   comes into view above the bar, the bar goes away and the row in the list is the highlighted one, once.
   Scroll past him to the end: the bar comes back. Scroll up to the top with him far down: the bar is there.
4. **In the top.** Pick a category where his player is in the first rows (or scroll the list down and open
   the category of a player near the top): no bar.
5. **All twelve categories.** Click each chip. The list starts at the top each time; every tab with a coach
   player has a bar or an in-place highlight, Tackles, Sacks, Interceptions, Extra Points and Net Punting
   Yards included; Passing TDs shows his TD rank (compare with the rank on his player page), not his
   passing yards rank.
6. **Your player is the starter.** In Rushing Yards the highlighted player is the team's leading rusher, not
   a backup (cross-check on the roster page).
7. **Photo and logo.** Each row has a face in a circle and the team logo with the abbreviation. Switch theme:
   the logo follows it. Block one photo (devtools, block the request): the circle shows initials, no broken
   image. A team with no logo shows the colored badge.
8. **A row opens the player.** Click a list row, then the bar: both open `/play/players/<id>?from=standings&category=<key>`,
   and the back link there returns to this category.
9. **Keyboard and reader.** Tab: focus reaches the scroll box, then the rows in order; the bar's link is
   skipped. Page Down scrolls the box. With VoiceOver on: the box is announced as a region with its label, and
   the coach's player is read once.
10. **No overflow.** At 360 px there is no horizontal scroll on the page or the box; a long name is cut with an
    ellipsis before it pushes the value off the row; the bar hides no more than its own row.
11. **Reduced motion.** With "reduce motion" on, the bar appears and goes away without any animation (there is
    none to start with).
12. **Smooth scroll on a phone.** Open Tackles (the longest list) at 390 px in the device emulation with 4x CPU
    throttling and scroll fast from top to bottom: no blank frames, no jump of the bar. Record the row count.
13. **Empty and edge states.** Before any game is played (new career): "No players found for this category",
    no bar. A coach's player with no stat row in a category whose list has other players (a back-up
    position the team never used): the bar shows him with `0`, `0.0/game` and a dash for the rank.

Record each result and a screenshot per state (desktop dark, desktop light, phone light, phone dark) in the
PR's "How it was tested", and list every deviation from the artboards with its reason.

## Budget check (SC-006)

After the build, run the payload script of `measure/payload.test.ts.txt` as research.md R1 describes and
record, for the default category and for Tackles: rows, kilobytes, and the read's median time on the test
database. Budget: the default category's read is not slower than today's 192 ms and Tackles is not larger
than today's 79.6 KB.
