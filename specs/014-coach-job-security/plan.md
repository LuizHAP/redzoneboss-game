# Implementation Plan: Coach job security

**Branch**: `lpansarini/red-14-cargo-confianca-do-dono-da-torcida-e-do` | **Date**: 2026-11-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/014-coach-job-security/spec.md`

## Summary

After each game of the career's team the server updates three trust values from the result, writes
them to a new table, and decides a dismissal. The weekly close (`advanceSeasonWeek`, which already
finalizes games and writes the league news) is the one place that does it, inside its transaction.
A dismissal writes a row plus three to five offers and blocks the career (the session reads a
`dismissed` flag with the career it already loads) until `acceptJobOffer` points the career at the
offered team. The Central gets a job block, there is a `/play/job` page and a `/play/fired` screen,
all drawn on the Design canvas (v26). The rules are pure functions in a new `domains/job` with
named thresholds.

## Technical Context

**Language/Version**: TypeScript (Node, React 19, Next.js App Router)

**Primary Dependencies**: Drizzle ORM over Supabase Postgres, Zod, the existing league services

**Storage**: four new tables (`career_job_standings`, `career_season_goals`, `career_dismissals`,
`career_job_offers`), new only: the previous release ignores them (constitution V)

**Testing**: Vitest on PGlite for services, pure unit tests for the rules, a simulated full season
for the dismissal rate (SC-001/002/003), Testing Library for screens

**Target Platform**: the site's Next app (Server Components and Server Actions), no new API

**Project Type**: monorepo web app (league logic in `packages/league`, screens in `packages/website`)

**Performance Goals**: the job block adds no query to the Central beyond one read (SC-005); the
weekly close adds a bounded number of reads (one roster read for strength, one standing insert)

**Constraints**: deterministic (offers seeded by the dismissal id), idempotent per game, thresholds
named, no database calls in the rule functions

**Scale/Scope**: 3 screens (+ phone), 4 tables, ~12 new league files, 3 events, 1 server action

## Constitution Check

- **I Spec-driven from Linear**: spec, branch and Linear issue match; artboards drawn first. Pass.
- **II Tested rules**: every rule is a pure function with tests in bands (values by range, never the
  exact tuned numbers) and a simulated season for the rates. Pass.
- **III Code organization**: camelCase folders and files, no index files, types separate, files
  under 150 lines. Pass.
- **IV Server-authoritative, deterministic**: trust, dismissal and offers are computed on the server;
  offers are seeded. Pass.
- **V Isolated environments, versioned data**: new tables only; the old release never reads them;
  readers tolerate a career with no rows (it gets starting values lazily). Pass.
- **VI Measured features**: three events, one feature entry and charts. Pass.

No violations to justify.

## Project Structure

### Documentation (this feature)

```text
specs/014-coach-job-security/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/job.md
└── tasks.md
```

### Source Code

```text
packages/
├── database/src/schema/careerJob.ts            # the four tables
├── shared/src/types/job.ts                      # JobStanding, HubJob, Dismissal, JobOffer, goals
├── league/src/
│   ├── domains/job/
│   │   ├── jobThresholds/jobThresholds.ts       # every number, named
│   │   ├── seasonGoal/seasonGoal.ts             # rank -> goal, expected wins
│   │   ├── gameTrust/gameTrust.ts               # one game -> three deltas, clamped
│   │   ├── jobStatus/jobStatus.ts               # score, status, goal position
│   │   ├── dismissalRule/dismissalRule.ts       # streak rule and Black Monday
│   │   ├── offerChoice/offerChoice.ts           # 3-5 distinct teams, seeded
│   │   └── jobFactors/jobFactors.ts             # the biggest reasons, as codes
│   ├── repositories/job/                        # standings, goals, dismissals, offers rows
│   └── services/job/
│       ├── recordWeekJob.ts                     # called by advanceSeasonWeek
│       ├── loadTeamStrength.ts                  # rank of the 32 teams by lineup strength
│       ├── loadJobStanding.ts                   # Central block and job page
│       ├── loadDismissal.ts                     # the fired screen
│       └── acceptJobOffer.ts                    # moves the career to the offered team
└── website/
    ├── app/play/job/page.tsx, app/play/fired/page.tsx
    └── game/
        ├── components/hq/jobBlock/              # the Central block
        ├── screens/jobScreen/, screens/firedScreen/
        ├── server/actions/acceptJobOffer.ts
        ├── server/data/job/                     # reads for the pages
        └── lib/job/                             # labels, copy, address
```

**Structure Decision**: the rules in `domains/job` have no database; the services own the reads and
writes; the website only presents, like RED-16's news.

## Phases

### Phase 0: research

See [research.md](research.md): where to hook the weekly close, how a dismissal blocks a career,
how the goal and the strength rank are found, how the offers are chosen, and what the first
version leaves out.

### Phase 1: design

[data-model.md](data-model.md), [contracts/job.md](contracts/job.md) and
[quickstart.md](quickstart.md).

## Post-design Constitution Check

Unchanged: all six principles still pass. The only cost added to existing paths is a `dismissed`
flag on `readActiveCareer` (a subquery in the query that already runs) and one more read for the
Central's job block.
