# Research: Game details on the Central

## Kickoff: stored or derived

- **Decision**: derive it when the snapshot is built, from the week's games. No column, no
  migration.
- **Rationale**: every existing season gets kickoffs at once (FR-003), a played game never changes,
  and the migration rules (an old release runs on the new schema until the deploy) are not touched.
  The slot is a pure function of the week's game ids, so it is stable between reloads.
- **Alternatives**: a `kickoff_time` column plus a backfill migration. Rejected for now: it adds a
  data migration over 272 games per season and two writers (schedule generator and backfill) for
  data nobody edits. If real, editable kickoffs are wanted later, the column is the follow-up and
  `kickoff` in the snapshot does not change shape.

## Slots

- **Decision**: a week's games, sorted by id, take the slots in this order: Thursday 8:15 PM (1),
  Sunday 1:00 PM (the first batch), Sunday 4:05 PM (a few), Sunday 4:25 PM (a few), Sunday 8:20 PM
  (1), Monday 8:15 PM (1). Weeks with fewer games (playoffs) keep the prime-time slots last and the
  1:00 PM slot first, so a single game plays on Sunday 8:20 PM or 1:00 PM by round. Day is `scheduled_date`
  (the Thursday) plus 0, 3 or 4 days; time is a label in Eastern Time.
- **Rationale**: matches the design's examples ("4:25 PM", "SUN 8:20 PM", "MON 8:15 PM") and the
  NFL's shape without a calendar of real kickoffs.
- **Alternatives**: random slots from a seed. Rejected: no reason to be random, and sorted ids are
  reproducible in tests.

## Time zone

- **Decision**: kickoff is `{ date: 'YYYY-MM-DD', time: '4:25 PM' }`, both already in Eastern Time.
  The browser formats the date with `timeZone: 'UTC'` as `gameDateLabel` does and appends the time.
- **Rationale**: no instant conversion, so no daylight-saving arithmetic and no day shift for
  players in Brazil.

## Live clock

- **Decision**: `live` is `{ quarter, clock }` read from `games.quarter` and `games.time_remaining`
  for a game with status `in_progress`, otherwise null. Quarter 0 or a missing clock gives null.
- **Rationale**: the worker already writes both columns (`weekScoreboard` and `revealWeekGames`
  read them), so no worker change is needed. Overtime shows "OT".
- **Open point for the tasks**: confirm in a running game how often the worker writes the two
  columns; if it only writes them at the end of a play batch, the Central's refresh interval is the
  bound in SC-002.

## Division tag and stadium

- **Decision**: `matchup = { division: 'NFC North' | null, stadium: string | null }`, built from the
  two teams (same conference and division gives the tag) and the home team's stadium name.
- **Rationale**: the data is already loaded for the standings and the team summary.

## Score of the game in progress

- **Decision**: not in this spec. RED-36 makes Resume continue the game; until then a stored score
  would mislead.
