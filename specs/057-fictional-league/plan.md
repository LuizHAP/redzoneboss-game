# Implementation Plan: A Fictional Demo League for Marketing Screenshots

**Branch**: `lpansarini/red-57-liga-ficticia-times-cidades-e-cores-proprios-sem-nomes-de` |
**Date**: 2026-10-12 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/057-fictional-league/spec.md`

## Summary

The game keeps the real league. A maintainer who needs the site's preview capture runs
`yarn db:demo-league`. The command rewrites the local database in place:

- teams known only by their city, with their own abbreviations and stadiums, and their real colors;
- players with fictional names, checked against an athlete blocklist;
- Red and Blue conferences, the Boss Bowl and the Redzone League.

`yarn db:reset` brings the real league back.

The Central stops using names fixed in the code:

- a new `league_identity` row names the league, the conferences and the final; the Central shows
  the conference names;
- a small helper shows a city-only team once.

Narrowed on 2026-10-12 to the Central only (spec, Clarifications): the franchise choice, roster,
standings, schedule, live game, commentary and the default season name are not changed.

With the real league, every screen renders exactly as today. An automated check compares the demo
with the real teams, stadiums and athletes. The site's blurred preview is replaced by
a sharp Central captured in a demo session. Research: [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 5 on Node 24 (`.nvmrc`); the script runs with `tsx`, like the
other `db:*` scripts

**Primary Dependencies**:

- backend: Drizzle ORM and postgres-js;
- site and game: Next.js 16 and React 19, plus `@supabase/ssr` and supabase-js for the public read;
- no new package.

**Storage**: Supabase Postgres.

- A new table, `league_identity`, created by a migration with the real values.
- The demo changes only rows in the local database.

**Testing**:

- Vitest everywhere;
- the backend on PGlite built from the migrations, for the demo script, the real-mark check and the
  identity migration;
- the site and game projects, for the helper, the identity read and provider, the commentary and
  the screens that change.

**Target Platform**:

- the local stack for capture sessions;
- the site and the game on Vercel, unchanged with the real league.

**Project Type**: monorepo web application (backend, shared, website with the game).

**Performance Goals**:

- `yarn db:demo-league` finishes in seconds: 1,792 players and 32 teams in one transaction;
- the identity read adds one cached query per 15 seconds to `/jogar`, as the game flag does.

**Constraints**:

- the demo never reaches the real project: it is not a migration, and the script refuses any
  database that is not on this machine;
- the real league renders exactly as today;
- only names are kept from the athlete data;
- the agent never starts dev servers.

**Scale/Scope**:

- one migration;
- one backend script folder with its data and tests;
- one identity read and provider, and one name helper;
- about 40 component files on the marketing screens, each changed only where it renders a team
  name, a conference label, the final's name or the league's name;
- the preview image;
- docs.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                           | How this plan complies                                                                                                                                                                                                                                                                                                                           |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I. Spec-Driven from Linear          | Started with `/start-issue RED-57`; the spec holds the issue verbatim. The user narrowed the scope (the game keeps the real league), and the spec was amended before any code. The plan's one change to a spec edge case and SC-003 (the capture keeps the local season) is recorded in the spec. Every file maps to an FR (Project Structure).  |
| II. Tested Rules                    | No simulation rule changes. Tests cover the demo script, the real-mark check (shown to report injected marks and the real league), the team-name helper and the identity read in both leagues, and the commentary. Existing suites, which assert the real names, must pass unchanged. That is how "the real league renders as before" is tested. |
| III. Code Organization              | camelCase folders and files named for what they do, types in `types.ts`, services under 150 lines, components under 200. The data lists live in data files. `schema.ts` already aggregates the Drizzle tables, and the new table joins it as the existing tables do.                                                                             |
| IV. Server-Authoritative Simulation | The engine is untouched. The commentary only renders names for the server's plays. The live game's fallback keeps its behavior; only its fixed team names become neutral.                                                                                                                                                                        |
| V. Isolated Environments and Data   | The demo script refuses non-local URLs (`assertLocalServices`) and writes no migration. The only migration is `league_identity` with the real values, applied to the real project by CI like any other. No machine reaches the real project.                                                                                                     |
| Quality Gates                       | Full suites, typecheck, lint, `lint:arch` and Prettier. For the UI, a check in the running app on the user's stack, with the real league and then the demo (quickstart steps 2 and 5).                                                                                                                                                           |

Result: PASS, no deviations.

Post-design re-check (after Phase 1): PASS.

- The design adds one table, holding real values, and no dependency.
- It keeps the real league's output identical, and keeps the demo local.

## Project Structure

### Documentation (this feature)

```text
specs/057-fictional-league/
├── spec.md
├── plan.md              # This file
├── research.md          # Phase 0 (R1–R12)
├── data-model.md        # Phase 1: league_identity, the demo teams, names, blocklist
├── quickstart.md        # Phase 1: validation, the capture session
├── contracts/
│   ├── demoLeagueCommand.md   # yarn db:demo-league
│   ├── leagueIdentity.md      # the identity read, labels and team-name helper
│   └── realMarkCheck.md       # findRealMarks and its tests
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
supabase/migrations/<timestamp>_league_identity.sql                FR-005, FR-011 (table, RLS, real row)
packages/backend/src/db/schema/leagueIdentity.ts                   FR-005 (+ the line in schema.ts)
packages/backend/src/db/demoLeague/
├── loadDemoLeague.ts          # CLI: env, local guard, connect, apply, report    FR-001, FR-002
├── applyDemoLeague.ts         # the transaction over teams, stadiums, players…   FR-001, FR-003–FR-006
├── demoTeams.ts               # 32 teams: city, abbreviation, stadium           FR-003, FR-004
├── demoLeagueIdentity.ts      # Redzone League, Red/Blue, Boss Bowl             FR-005
├── demoNamePools.ts           # common first names and surnames                 FR-006
├── demoPlayerNames.ts         # the seeded generator with its rejections        FR-006
├── normalizeName.ts, soundex.ts                                                  FR-006, FR-008
├── readNameList.ts            # reads the .txt lists                            FR-007
├── findRealMarks.ts           # the real-mark check                             FR-008
├── types.ts
├── data/athleteNames.txt, data/formerAthleteNames.txt, data/formerStadiumNames.txt   FR-007, FR-008
└── *.test.ts                  # apply, generator, check                         FR-001–FR-008, SC-001, SC-006
packages/backend/src/controllers/scheduleController/scheduleController.ts   FR-009 (default season name from the identity)
packages/backend/package.json, package.json        # db:demo-league scripts      FR-001
packages/website/lib/leagueIdentity/{readLeagueIdentity.ts,types.ts,*.test.ts}   FR-009, FR-011
packages/website/app/jogar/layout.tsx              # awaits the identity         FR-009
packages/website/game/lib/leagueIdentity/leagueIdentityContext.tsx               FR-009
packages/website/game/lib/teamNames/{teamNames.ts,teamNames.test.ts}             FR-003, FR-009, FR-011
packages/website/game/components/**, game/screens/**  # marketing screens only, per research R2/R5   FR-009, FR-011
packages/website/public/hqPreview.webp             # the sharp Central           FR-012
docs/DEMO_LEAGUE.md, docs/README.md, CLAUDE.md     # capture session, blocklist refresh   FR-013
```

**Structure Decision**:

- **The demo script** sits next to the other database scripts (`db/localAccount`,
  `db/referenceData`), so it reuses their environment loading and local guard.
- **The identity read** follows `lib/gameAvailability.ts` exactly, because the site already reads
  league-wide rows that way.
- **The name helper** lives in the game's `lib/`, where the components that use it import from.

## Complexity Tracking

No constitution violations to justify.
