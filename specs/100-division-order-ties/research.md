# Research: RED-100

## D1. Where the order comes from

- Decision: the server's order is the single source. `calculateDivisionStandings` groups by win
  percentage (tie = half a win), resolves two-team ties by head-to-head, then points for, then the
  season's coin toss, and stamps `divisionRank`. `recordSeeds`/`startPlayoffs` read the same rank,
  so division winner = rank 1.
- Rationale: FR-003 and FR-004 ask for the seeds' own rule. Reusing the order, instead of copying
  its rules into a second sort, cannot drift from it.
- Alternatives: a new shared comparator with win percentage then points for. Rejected: it would
  skip head-to-head and the coin toss, so it could still contradict the seeds on a tied top.

## D2. What happens to `divisionOrder`

- Decision: delete it with its test. Its only two callers are the tables.
- Alternatives: keep it and change its keys. Rejected: dead code, and a second ordering to keep
  in step with the seeds.

## D3. Tests

- The Central's `buildDivisionTable` test that expects point differential over server order is the
  bug's test; it is rewritten to the issue's cases and fails with the old sort.
- The Standings component test gets the same cases, fed in the server order.
- The standings service already carries the order, so a service test pins the issue's records
  (7-9-0 vs 7-8-1, 9-6-1 vs 9-5-2) to the seeds' order.
