# Quickstart: validate the coach ranking

1. **Rules**: `yarn workspace @endzone/league run test src/domains/ranking` (points, bonus cap,
   playoff, week start, boards, tie-break, change in places).
2. **Weekly close**: `yarn workspace @endzone/league run test src/services/ranking` (a game stores one
   row, a repeat adds none, the playoffs count double, hidden users and admins are off the boards, the
   week board ignores last week).
3. **Season**: the simulation keeps stronger records above weaker ones and lets an underdog win points.
4. **Page**: `yarn workspace @endzone/website run test game/screens/rankingScreen app/ranking`.
5. **Whole gate**: `yarn typecheck`, `yarn lint`, `yarn test`, `yarn ci:local <head>`.
6. **In the browser** (owner): open `/ranking` signed out and signed in, switch the boards, turn the
   profile switch off and see the coach leave; compare with the `Ranking` artboards at 1440 and 400 px.
