# Data Model: The Game Inside the Site, at /jogar

One table is added, `feature_flags` (research R13); no other table, migration or API payload
changes.

## Session

The signed-in state of a player, from Supabase Auth.

- **Before**: stored by the game in localStorage (`sb-<ref>-auth-token`). The site could not see
  it.
- **After**: stored in cookies on the whole domain (`@supabase/ssr`), readable by both areas:
  - the game reads and refreshes it in the browser, as before;
  - the site's header and hero read it on the server, only to choose the button's label;
  - sign-out clears it for both.
- **Lifecycle**: unchanged. Sign-up (which signs the player in while confirmations are off), sign-in,
  refresh while the game is open, sign-out, expiry. A session stored in localStorage before the
  change is not migrated.

## Game address

Each game screen has one address under `/jogar`. The list, the guards and the redirects are in
[contracts/routes.md](contracts/routes.md). The game's code builds its addresses from one module
(`game/navigation/gamePaths`), so no screen writes `/jogar` by hand.

## Theme preference

One value for the domain, `light`, `dark` or `system`, stored under the key `theme`. The site and
the game already used that key, and both switches now set the same preference.

## Feature flag

`feature_flags`: `key` (text, primary key), `enabled` (boolean, default false), `updated_at`.
RLS is on; `anon` and `authenticated` may read; only the database owner writes. The `game` row
starts off in every database (FR-018). The site reads it for every `/jogar` request and for its
button, keeping the answer for 15 seconds.
