# Endzone Simulator Refactor

## What This Is

Refactoring of the Endzone Simulator codebase (NFL football manager simulation game) to make it maintainable and support future feature development. The current code has severe technical debt with files 10-17x over size limits, making development difficult and bug-prone.

## Core Value

Code that is easy to understand, modify, and expand without breaking existing functionality. Every refactoring decision should improve maintainability first.

## Requirements

### Validated

_Inferred from existing codebase - capabilities that work and must remain functional._

- ✓ Game simulation engine (play-by-play, scoring, stats)
- ✓ Season management (schedule generation, week progression)
- ✓ Player and team data models
- ✓ React UI with Electron desktop app
- ✓ Backend API with Express and SQLite
- ✓ Authentication system with Supabase
- ✓ Real-time game play UI

### Active

_Current scope - what we're building toward._

- [ ] **Refactor critical files** - Break down files exceeding line limits (gamePlay.tsx: 3,074 lines, scheduleController: 2,617 lines, backgroundGameSimulation: 2,603 lines, playGenerator: 1,652 lines, matchEngine: 1,457 lines, GameState: 1,167 lines)
- [ ] **Establish SOLID patterns** - Single responsibility per file/module, proper separation of concerns, dependency injection
- [ ] **Improve error handling** - Replace generic catch blocks with proper error types and handling
- [ ] **Add type safety** - Remove `any` types, add proper TypeScript types everywhere
- [ ] **Implement OVR progression** - Player overall ratings change based on age and in-game performance
- [ ] **Implement Trading system** - Full negotiation system between teams for player trades

### Out of Scope

_Explicit boundaries - things we're not doing and why._

- **Adding features before refactoring** - Must create maintainable foundation first to avoid building on unstable ground
- **Changing tech stack** - Staying with React, Express, Electron, SQLite, Drizzle ORM
- **Rushing to finish** - Steady progress over speed; quality refactoring takes time
- **Rewriting from scratch** - Working with existing codebase, improving incrementally
- **Multiplayer/online features** - Single-player focus for now

## Context

**Current state:**

- Brownfield codebase with significant technical debt (documented in `.planning/codebase/CONCERNS.md`)
- 10+ files exceed line limits by 4-17x, violating Single Responsibility Principle
- Recent commits show recurring scoring bugs (3+ "Fix scoring low" commits)
- 431 instances of console.log in production code
- 10+ instances of `any` types reducing type safety
- Monolithic components (gamePlay.tsx combines game state, actions, stats, UI in 3,074 lines)

**Technical environment:**

- Monorepo with npm workspaces (@endzone/frontend, @endzone/backend, @endzone/shared)
- Frontend: React 18 + Vite + TanStack Router + Tailwind CSS + Radix UI
- Backend: Express.js + Drizzle ORM + SQLite (better-sqlite3)
- Desktop: Electron 28.1.0 for cross-platform builds
- Auth: Supabase for user authentication
- Shared: Zod schemas and TypeScript types between frontend/backend

**Motivation:**

- User wants to add OVR progression and Trading features
- Current codebase structure makes feature addition risky and difficult
- Refactoring will create stable foundation for future development
- Work will proceed at steady, constant pace (no deadline pressure)

## Constraints

- **Tech stack**: Must use existing stack (React, Express, Electron, SQLite) — Changing stack would be scope creep
- **Gameplay stability**: Game must remain playable throughout refactoring — Users should be able to play while we refactor
- **Time**: Steady progress, no rush — Quality over speed; refactoring is an investment, not a race
- **Backward compatibility**: Don't break existing saves or data — User's franchise data should survive refactoring

## Key Decisions

| Decision                                       | Rationale                                                         | Outcome   |
| ---------------------------------------------- | ----------------------------------------------------------------- | --------- |
| Refactor before adding features                | Current code too fragile for OVR progression and Trading features | — Pending |
| Tackle worst offenders first                   | Files 10-17x over limits are biggest bottlenecks                  | — Pending |
| Keep game playable during refactoring          | User wants steady progress, not complete shutdown                 | — Pending |
| SOLID principles and STYLE_GUIDE.md compliance | Project has documented standards that code currently violates     | — Pending |
| Brownfield approach                            | Working with existing code, not rewriting from scratch            | — Pending |

---

_Last updated: 2026-02-02 after initialization_
