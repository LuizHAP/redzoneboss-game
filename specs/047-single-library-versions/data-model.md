# Data Model: One Version of Each Library

No data changes: no table, migration or API payload changes.

The shared zod schemas (`packages/shared/src/schemas`) describe teams, stadiums, players, games,
seasons, plays and users, but nothing outside `packages/shared` parses with them; the backend and
the frontend import only their TypeScript types and constants (research R4). On zod 4 each schema
keeps what it accepts, what it rejects, the data it returns and the messages it writes, within the
exceptions listed in spec FR-004. The inferred types (`PlayerInput`, `TeamStatsInput` and the rest)
keep their shape. The parity tests of research R5 hold all of it.
