# Quickstart: RED-13

1. `yarn workspace @endzone/league run test src/domains/hub`
2. `yarn workspace @endzone/website run test game/components/hq game/screens/rosterScreen`
3. Revert the fix and confirm the new tests fail; reapply.
4. `yarn typecheck`, `yarn lint`, `yarn test`.
5. Browser: the Central and the Roster for a team below the floor (MIA) and one over the cap (NE)
   show the same payroll and the floor warning on MIA.
