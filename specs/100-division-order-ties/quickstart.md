# Quickstart: RED-100

1. `yarn workspace @endzone/league run test src/domains/hub src/domains/standings`
2. `yarn workspace @endzone/website run test game/components/standings`
3. Revert the fix (restore `.sort(divisionOrder)` in both tables) and confirm the new tests fail
   with Bills above Jets and Rams above 49ers; reapply.
4. `yarn typecheck`, `yarn lint`, `yarn test`.
5. Browser check on a finished season (servers already running): the Standings AFC East shows the
   Jets above the Bills, and the Central's division table agrees.
