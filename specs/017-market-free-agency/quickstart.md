# Quickstart: validate the market

1. **Rules**: `yarn workspace @endzone/league run test src/domains/market` (ask, interest monotonicity,
   validation order, cap summary, release rule, window, AI plan, expiring releases).
2. **Services**: `yarn workspace @endzone/league run test src/services/market` (an accepted offer joins
   the team, a refusal changes nothing, a repeated offer finds the player gone, releases free cap, the
   random-sequence invariant keeps every team under the cap and the roster limits, the AI is
   deterministic and never acts for the coach).
3. **Screens**: `yarn workspace @endzone/website run test game/screens/marketScreen game/components`.
4. **Whole gate**: `yarn typecheck`, `yarn lint`, `yarn test`, `yarn ci:local <head>`.
5. **In the browser** (owner): finish a season, open `/play/market`, filter the free agents, make a low
   and a high offer, release a player from the Roster, check the Central block; compare with the
   `Market` boards at 1440 and 390 px.
