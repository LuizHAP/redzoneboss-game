# Quickstart: checking the game's server in the site

Run from `.worktrees/red-82`. The owner runs `yarn dev` from this worktree; agents never start it.
`yarn db:reset` first (it also turns the `game` flag off: turn it on as `CLAUDE.md` says), and sign in
with the local account.

## After each pull request

1. `yarn test`, `yarn typecheck`, `yarn lint`, `yarn prettier --check .` green.
2. The screens moved so far show their data and their changes work; the browser's network panel
   shows no request to `localhost:3001` from them (SC-001 for the moved screens).
3. Without a session, a moved page opens the sign-in page; a moved change answers `not_signed_in`
   (the server tests cover every change, SC-002).
4. With the flag off, the moved pages and changes answer 404 (SC-005).

## After pull request 3 (the whole issue)

1. Stop the Express (`:3001`). Play the whole path: choose a franchise, the Central, roster (open a
   player), schedule, standings (filter by team, share the address), a live game from the coin toss
   to the final, Continue to Next Week, the next week's Central. No request goes to `:3001`.
2. Two copies of the site's server: covered by the server tests (alternate snaps on two server
   instances give one play-by-play, SC-003).
3. Publish mid-game, locally: with a game open, rebuild the site (`yarn workspace @endzone/website
build && start` by the owner) or restart the dev server; the next snap reloads the page once and
   the game continues at the same snap (SC-004).
4. Measure: the live game's measurement against the site (research D13); record the median and 95th
   percentile in the spec next to RED-81's 21 ms and 27 ms (SC-006). With the dev server running from
   this checkout, take the local account's game of the season's current week and play it through
   the actions (the actions take any game of the team, so a game of a later week would be played
   ahead of the season):

   ```bash
   set -a; . ./.env.development.local; set +a
   psql "$DATABASE_URL" -Atc "select g.id from games g join seasons s on s.id = g.season_id
     join users u on u.favorite_team_id in (g.home_team_id, g.away_team_id)
     where u.email = '$LOCAL_ACCOUNT_EMAIL' and g.week = s.current_week and g.status = 'scheduled'"
   yarn workspace @endzone/website run measure:live-game <gameId>
   ```

## The owner's steps before production

- Vercel, project `website`, Production variables: `DATABASE_URL` to the real Supabase project's
  transaction pooler (port 6543).
- The functions' region: `"regions": ["cle1"]` in `packages/website/vercel.json` (Cleveland), next
  to the real Supabase project's database in AWS `us-east-2` (Ohio), read on 2026-10-20 from the
  database host's address against AWS's published IP ranges.
