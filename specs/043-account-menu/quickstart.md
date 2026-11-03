# Quickstart: RED-43

1. `yarn workspace @endzone/website run test game/components/gameShell game/server/session lib/analytics`
2. Revert the header change and confirm the new tests fail; reapply.
3. `yarn typecheck`, `yarn lint`, `yarn test`.
4. Browser (servers already running): open `/play/dashboard` at 1440 and 400 px, open the menu,
   go to Profile, come back, sign out; no sideways scroll.
