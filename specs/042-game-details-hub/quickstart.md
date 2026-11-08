# Quickstart: Game details on the Central

Prerequisites: local Supabase with the real league (`yarn db:reset`), the game's flag on, the site
running on its port.

1. **Kickoff**: sign in, open `/play/dashboard`. The week card header and center show a time, and
   Around the league shows a time or day plus time for every game. The calendar rows show one too.
2. **Existing season**: the same screen on a career created before this change; no game lacks a
   kickoff.
3. **Division and stadium**: open a week where the team plays a division rival. The card shows
   "In division · <division>" under the strength bar and the stadium under the matchup. Open a
   non-division week: no tag, stadium still there.
4. **Live**: start the week's game and return to the Central. The card and Around the league show
   "Q<n> <clock>" for the game in progress, and nothing for finished or unstarted games.
5. **Widths**: repeat 1 to 4 at 1440 px and at 400 px; nothing overflows or overlaps.
6. **Tests**: `yarn test:league` and `yarn test:website` pass, `yarn typecheck`, `yarn lint`.
