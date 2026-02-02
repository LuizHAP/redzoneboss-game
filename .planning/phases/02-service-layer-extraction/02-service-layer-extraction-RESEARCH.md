# Phase 2: Service Layer Extraction - Research

**Researched:** 2026-02-02
**Domain:** Node.js/Express.js backend refactoring with Drizzle ORM
**Confidence:** HIGH

## Summary

Phase 2 focuses on extracting business logic from bloated Express.js controllers into focused services and implementing a repository pattern for data access. The primary targets are `scheduleController` (2,617 lines) and `backgroundGameSimulation` (2,605 lines), which violate the STYLE_GUIDE.md's 150-line service limit.

The research confirms that the **repository pattern with Drizzle ORM** is well-established in the TypeScript community, with official documentation and multiple implementation guides available. For service layer extraction from Express.js controllers, **layered architecture** and **onion architecture** patterns are the current best practices for 2025-2026.

Splitting large files follows **SOLID principles** (especially Single Responsibility Principle), with decomposition by functionality and sub-tasks being the recommended approach. Testing strategies recommend **in-memory SQLite** for repository unit tests and **integration tests** for service orchestration verification.

**Primary recommendation:** Implement bottom-up refactoring starting with repositories, then extract services, and finally thin controllers—following the Strangler Fig pattern with atomic commits and the existing 592-test safety net from Phase 1.

## Standard Stack

### Core

| Library        | Version         | Purpose                      | Why Standard                                                              |
| -------------- | --------------- | ---------------------------- | ------------------------------------------------------------------------- |
| Drizzle ORM    | Latest (v0.41+) | Type-safe SQL queries        | Official documentation, active GitHub, 73% faster cold starts than Prisma |
| better-sqlite3 | Current         | In-memory SQLite for testing | Industry standard for SQLite testing                                      |
| Vitest         | v4+             | Unit and integration testing | Faster than Jest, native ESM support, 2025 migration guides available     |

### Supporting

| Library | Version | Purpose            | When to Use                                        |
| ------- | ------- | ------------------ | -------------------------------------------------- |
| zod     | Latest  | Runtime validation | Input validation in services (already in codebase) |
| uuid    | Latest  | ID generation      | Already used throughout codebase                   |

### Alternatives Considered

| Instead of         | Could Use                     | Tradeoff                                                          |
| ------------------ | ----------------------------- | ----------------------------------------------------------------- |
| Drizzle ORM        | Prisma                        | Drizzle is 90% lighter, uses pure TypeScript, better performance  |
| Repository pattern | Direct Drizzle in controllers | Repositories enable testing, separation of concerns (recommended) |
| In-memory SQLite   | Mocked repositories           | In-memory provides real SQL testing vs mocking complexity         |

**Installation:**

```bash
# Core dependencies already installed
npm install drizzle-orm better-sqlite3

# Development dependencies for testing
npm install -D vitest @vitest/coverage-v8
```

## Architecture Patterns

### Recommended Project Structure

```
packages/backend/src/
├── controllers/           # Thin HTTP layer (max 200 lines)
│   └── [resource]/
│       ├── index.ts       # HTTP handling only (request/response, status codes)
│       ├── types.ts       # Request/Response types
│       └── index.test.ts  # Controller tests (mock services)
│
├── services/              # Business logic layer (max 150 lines per file)
│   └── [domain]/
│       ├── index.ts       # Service export
│       ├── types.ts       # Service-specific types
│       └── index.test.ts  # Service unit tests
│
├── repositories/          # Data access layer (NEW)
│   └── [entity]/
│       ├── I[Entity]Repository.ts  # Repository interface
│       ├── Drizzle[Entity]Repository.ts  # Drizzle implementation
│       └── index.test.ts  # Repository tests with in-memory SQLite
│
└── db/
    └── schema/            # Existing Drizzle schemas (no changes)
```

### Pattern 1: Repository Pattern with Drizzle ORM

**What:** Interface-based data access layer that abstracts Drizzle ORM operations.

**When to use:** All database operations should go through repositories. Controllers and services never import from `@/db/schema` directly.

**Example:**

```typescript
// repositories/game/IGameRepository.ts
import type { Game, NewGame } from '@/db/schema';

export interface IGameRepository {
  findById(id: string): Promise<Game | null>;
  findByWeek(week: number, seasonId: string): Promise<Game[]>;
  create(game: NewGame): Promise<Game>;
  update(id: string, data: Partial<Game>): Promise<Game>;
  delete(id: string): Promise<void>;
  transaction<T>(callback: (tx: Transaction) => Promise<T>): Promise<T>;
}

// repositories/game/DrizzleGameRepository.ts
import { eq, and } from 'drizzle-orm';
import { games } from '@/db/schema';
import type { IGameRepository } from './IGameRepository';
import type { Database } from '@/db/connection';

export class DrizzleGameRepository implements IGameRepository {
  constructor(private db: Database) {}

  async findById(id: string): Promise<Game | null> {
    const result = await this.db.select().from(games).where(eq(games.id, id)).limit(1);
    return result[0] || null;
  }

  async transaction<T>(callback: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.db.transaction(callback);
  }
}
```

**Source:** Pattern adapted from [Repository Pattern in Nest.js with Drizzle ORM](https://medium.com/@vimulatus/repository-pattern-in-nest-js-with-drizzle-orm-e848aa75ecae) and [Atomic Repositories in Clean Architecture and TypeScript](https://blog.sentry.io/atomic-repositories-in-clean-architecture-and-typescript/).

### Pattern 2: Service Layer Extraction

**What:** Extract business logic from controllers into focused services (max 150 lines per file).

**When to use:** Whenever controller logic exceeds 200 lines or handles multiple responsibilities (scheduling, simulation, stats calculation).

**Example - Before (Controller with Business Logic):**

```typescript
// ❌ BAD - 2,617 lines mixing HTTP and business logic
export async function generateSchedule(req: Request, res: Response) {
  initDatabase();
  const db = getDatabase();
  const { seasonId, startDate } = req.body;

  // 500+ lines of schedule generation logic
  const allTeams = await db.select().from(teams);
  const teamsByDivision = /* ... complex grouping ... */;
  const generatedGames = /* ... 300+ lines of NFL scheduling ... */;

  await db.insert(games).values(generatedGames);
  res.json({ success: true });
}
```

**Example - After (Thin Controller + Service):**

```typescript
// ✅ GOOD - Controller handles HTTP only
// controllers/schedule/index.ts (max 200 lines)
export async function generateSchedule(req: Request, res: Response) {
  const { seasonId, startDate } = req.body;

  if (!seasonId) {
    throw BadRequestError('Season ID is required');
  }

  const schedule = await scheduleGeneratorService.generate(seasonId, startDate);
  res.json({ success: true, data: schedule });
}

// services/scheduleGenerator/index.ts (max 150 lines)
export class ScheduleGeneratorService {
  constructor(
    private gameRepo: IGameRepository,
    private teamRepo: ITeamRepository,
    private seasonRepo: ISeasonRepository
  ) {}

  async generate(seasonId: string, startDate?: string) {
    const season = await this.seasonRepo.findById(seasonId);
    if (!season) throw new NotFoundError('Season not found');

    const teams = await this.teamRepo.findAll();
    const games = this.createNFLSchedule(teams, seasonId, startDate);

    await this.gameRepo.createMany(games);
    return { gamesGenerated: games.length };
  }

  private createNFLSchedule(teams: Team[], seasonId: string, startDate?: string) {
    // Scheduling logic extracted here
  }
}
```

**Source:** Pattern from [Best Practices for Structuring an Express.js Project](https://dev.to/moibra/best-practices-for-structuring-an-expressjs-project-148i) and [Understanding Layered Architecture in Express.js Backend](https://www.linkedin.com/pulse/understanding-layered-architecture-expressjs-backend-earic).

### Pattern 3: Splitting Large Files by Responsibility

**What:** Decompose files exceeding limits by identifying distinct responsibilities and extracting to focused modules.

**When to use:** Files exceeding STYLE_GUIDE.md limits (services max 150 lines, controllers max 200 lines).

**Decomposition Strategy for backgroundGameSimulation.ts (2,605 lines):**

1. **Identify responsibilities** through code analysis:
   - Game state management (quarter, score, possession)
   - Play execution logic (run, pass, field goals, punts)
   - Player stat tracking
   - Worker orchestration (multiple parallel games)
   - Time management (simulation speed, play intervals)

2. **Extract to focused services** (one per responsibility):

   ```
   services/backgroundGameSimulation/
   ├── index.ts                    # Main orchestration (150 lines)
   ├── GameStateService.ts         # Game state management (150 lines)
   ├── PlayExecutionService.ts     # Play-by-play logic (150 lines)
   ├── WorkerOrchestrationService.ts  # Parallel game workers (150 lines)
   └── TimeManagementService.ts    # Simulation timing (150 lines)
   ```

3. **Maintain public API** for backward compatibility:

   ```typescript
   // New modular implementation
   class BackgroundGameSimulationService {
     private gameState = new GameStateService(db);
     private playExecution = new PlayExecutionService(db);
     private workers = new WorkerOrchestrationService(db);

     // Existing API preserved
     async simulateGameInstant(gameId: string) {
       /* ... */
     }
     async startWeekSimulation(week: number) {
       /* ... */
     }
   }
   ```

**Source:** Strategy from [How can I split a huge typescript file into smaller modules](https://stackoverflow.com/questions/72024840/how-can-i-split-a-huge-typescript-file-into-smaller-modules) and [Explain SOLID principles using JavaScript and TypeScript](https://blog.shams-nahid.com/solid-principles-using-javascript) (April 2025).

### Anti-Patterns to Avoid

- **Business logic in controllers:** Controllers should only handle HTTP concerns (validation, parsing, status codes)
- **Direct Drizzle imports in services:** Services use repositories, not Drizzle directly
- **God services:** Services over 150 lines should be split by responsibility
- **Tight coupling to Express:** Services should not depend on Request/Response types
- **Generic catch blocks:** Use specific error types (see "Error Handling" section)

## Don't Hand-Roll

| Problem                         | Don't Build                                | Use Instead                                           | Why                                                                 |
| ------------------------------- | ------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------- |
| Database queries in controllers | Custom Drizzle calls in every controller   | Repository layer                                      | Enables testing, separates concerns, follows DIP                    |
| Transaction management          | Manual transaction handling with try/catch | Drizzle's built-in `db.transaction()`                 | Automatic rollback on errors, official pattern                      |
| Error handling middleware       | Generic catch blocks throwing 500 errors   | Specific error types (NotFoundError, ValidationError) | Proper HTTP status codes, better debugging                          |
| Mock databases for tests        | Custom mock implementations                | In-memory SQLite with better-sqlite3                  | Real SQL execution, tests actual queries, catches schema mismatches |
| Schedule generation logic       | Complex NFL scheduling from scratch        | Extracted service with clear algorithm                | Testable, reusable, maintainable                                    |

**Key insight:** The repository pattern and service layer extraction are NOT over-engineering—they enable the 592-test safety net to work effectively and prevent regression during refactoring. Custom solutions in these areas lead to unmaintainable code (as evidenced by the current 2,600-line files).

## Common Pitfalls

### Pitfall 1: Breaking API Compatibility During Refactoring

**What goes wrong:** Frontend or existing tests break because service/method signatures changed.

**Why it happens:** Refactoring changes public interfaces without maintaining backward compatibility.

**How to avoid:**

1. **Use Strangler Fig pattern:** Keep old code running alongside new code
2. **Maintain facade:** Create new implementation behind existing interface
3. **Atomic commits:** Each change independently revertable
4. **Test first:** Phase 1's 592 tests prevent regression

```typescript
// ✅ GOOD - Maintain compatibility during transition
export class BackgroundGameSimulationService {
  // Old API preserved
  async simulateGameInstant(gameId: string) {
    // Delegate to new modular implementation
    return this.modularSimulator.simulate(gameId, 'instant');
  }
}
```

**Warning signs:** Tests failing after refactoring, needing to update frontend and backend simultaneously

### Pitfall 2: Repository Over-Abstraction

**What goes wrong:** Creating generic `BaseRepository` with CRUD methods that aren't used, or complex repository hierarchies.

**Why it happens:** Applying patterns blindly without considering actual needs.

**How to avoid:**

1. **Interface-first:** Define what you actually need, not generic CRUD
2. **YAGNI:** Don't add methods until you need them
3. **Concrete implementations:** Start with specific repositories, extract common patterns later

```typescript
// ❌ BAD - Over-engineered generic repository
interface BaseRepository<T> {
  findById(id: string): Promise<T>;
  findAll(): Promise<T[]>;
  create(data: Omit<T, 'id'>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  delete(id: string): Promise<void>;
}

// ✅ GOOD - Specific to actual needs
interface IGameRepository {
  findByWeek(week: number, seasonId: string): Promise<Game[]>;
  findById(id: string): Promise<Game | null>;
  updateScore(id: string, homeScore: number, awayScore: number): Promise<void>;
}
```

**Warning signs:** Repository methods that are never called, complex inheritance hierarchies

### Pitfall 3: Transaction Rollback Failures

**What goes wrong:** Database changes persist even when errors occur, leaving data in inconsistent state.

**Why it happens:** Not using Drizzle's transaction API correctly, or async errors not propagating.

**How to avoid:**

1. **Always use `db.transaction()`** for multi-step operations
2. **Throw errors within transaction** to trigger rollback
3. **Await all promises** before transaction completes

```typescript
// ❌ BAD - Manual error handling, no rollback
async createGameWithStats(game: NewGame, stats: NewTeamStats) {
  try {
    await db.insert(games).values(game);
    await db.insert(teamStats).values(stats);
  } catch (error) {
    console.error(error);
    // Game already inserted, rollback failed!
  }
}

// ✅ GOOD - Automatic rollback on error
async createGameWithStats(game: NewGame, stats: NewTeamStats) {
  return db.transaction(async (tx) => {
    const [newGame] = await tx.insert(games).values(game).returning();
    await tx.insert(teamStats).values({ ...stats, gameId: newGame.id });
    return newGame;
  });
}
```

**Warning signs:** Partial data in database after errors, inconsistent state

### Pitfall 4: Testing Against Production Database

**What goes wrong:** Tests run against real database, slow down CI, risk data corruption, can't run in parallel.

**Why it happens:** Not setting up test database configuration, or relying on existing database seeds.

**How to avoid:**

1. **Use in-memory SQLite for unit tests**
2. **Separate test database config** (Vitest setup file)
3. **Reset database between tests**

```typescript
// ✅ GOOD - In-memory SQLite for tests
import { Database } from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

export function createTestDatabase() {
  const sqlite = new Database(':memory:'); // In-memory!
  return drizzle(sqlite);
}

// Test setup
beforeEach(() => {
  testDb = createTestDatabase();
  runMigrations(testDb);
});

afterEach(() => {
  testDb.close(); // Clean in-memory DB
});
```

**Warning signs:** Tests affecting production data, slow test execution, tests can't run in parallel

### Pitfall 5: Ignoring STYLE_GUIDE.md File Size Limits

**What goes wrong:** Services and controllers continue growing beyond limits during refactoring.

**Why it happens:** Focusing on functionality without monitoring file size.

**How to avoid:**

1. **Automated checks:** ESLint rule to enforce file size limits
2. **Pre-commit hooks:** Prevent committing oversized files
3. **Regular refactoring:** Split files as they approach limits

**Warning signs:** Services approaching 150 lines, controllers approaching 200 lines

## Code Examples

### Repository Implementation with Transaction Support

```typescript
// repositories/game/IGameRepository.ts
import type { Game, NewGame } from '@/db/schema';

export interface IGameRepository {
  findById(id: string): Promise<Game | null>;
  findByWeek(week: number, seasonId: string): Promise<Game[]>;
  create(game: NewGame): Promise<Game>;
  createMany(games: NewGame[]): Promise<void>;
  updateScore(id: string, homeScore: number, awayScore: number): Promise<void>;
  transaction<T>(callback: (tx: Transaction) => Promise<T>): Promise<T>;
}

// repositories/game/DrizzleGameRepository.ts
import { eq, and } from 'drizzle-orm';
import { games } from '@/db/schema';
import type { IGameRepository } from './IGameRepository';
import type { Database } from '@/db/connection';

export class DrizzleGameRepository implements IGameRepository {
  constructor(private db: Database) {}

  async findById(id: string): Promise<Game | null> {
    const result = await this.db.select().from(games).where(eq(games.id, id)).limit(1);
    return result[0] || null;
  }

  async findByWeek(week: number, seasonId: string): Promise<Game[]> {
    return this.db
      .select()
      .from(games)
      .where(and(eq(games.week, week), eq(games.seasonId, seasonId)));
  }

  async create(game: NewGame): Promise<Game> {
    const [newGame] = await this.db.insert(games).values(game).returning();
    return newGame;
  }

  async createMany(games: NewGame[]): Promise<void> {
    await this.db.insert(games).values(games);
  }

  async updateScore(id: string, homeScore: number, awayScore: number): Promise<void> {
    await this.db
      .update(games)
      .set({ homeScore, awayScore, status: 'completed' })
      .where(eq(games.id, id));
  }

  async transaction<T>(callback: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.db.transaction(callback);
  }
}
```

**Source:** Pattern adapted from [Drizzle ORM Transactions](https://orm.drizzle.team/docs/transactions) and [Atomic Repositories in Clean Architecture and TypeScript](https://blog.sentry.io/atomic-repositories-in-clean-architecture-and-typescript/).

### Repository Unit Test with In-Memory SQLite

```typescript
// repositories/game/index.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { Database } from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { games } from '@/db/schema';
import { DrizzleGameRepository } from './DrizzleGameRepository';

function createTestDatabase() {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite);
  // Run migrations
  migrate(db, { migrationsFolder: './drizzle' });
  return db;
}

describe('DrizzleGameRepository', () => {
  let repository: DrizzleGameRepository;
  let db: ReturnType<typeof drizzle>;

  beforeEach(() => {
    db = createTestDatabase();
    repository = new DrizzleGameRepository(db);
  });

  it('should find game by id', async () => {
    const [game] = await db
      .insert(games)
      .values({
        id: 'game-1',
        homeTeamId: 'team-1',
        awayTeamId: 'team-2',
        stadiumId: 'stadium-1',
        seasonId: 'season-1',
        scheduledDate: '2024-09-08',
        week: 1,
        status: 'scheduled',
        homeScore: 0,
        awayScore: 0,
      })
      .returning();

    const found = await repository.findById('game-1');
    expect(found).toEqual(game);
  });

  it('should return null when game not found', async () => {
    const found = await repository.findById('nonexistent');
    expect(found).toBeNull();
  });

  it('should update game score', async () => {
    await db.insert(games).values({
      id: 'game-1',
      homeTeamId: 'team-1',
      awayTeamId: 'team-2',
      stadiumId: 'stadium-1',
      seasonId: 'season-1',
      scheduledDate: '2024-09-08',
      week: 1,
      status: 'scheduled',
      homeScore: 0,
      awayScore: 0,
    });

    await repository.updateScore('game-1', 24, 17);

    const game = await repository.findById('game-1');
    expect(game?.homeScore).toBe(24);
    expect(game?.awayScore).toBe(17);
    expect(game?.status).toBe('completed');
  });
});
```

**Source:** Testing pattern from [Unit testing NestJS with TypeORM in memory](https://dev.to/webeleon/unit-testing-nestjs-with-typeorm-in-memory-l6m) adapted for Drizzle ORM.

### Service Layer with Proper Error Handling

```typescript
// services/scheduleGenerator/types.ts
export interface ScheduleGeneratorOptions {
  seasonId: string;
  startDate?: string;
}

export interface ScheduleResult {
  gamesGenerated: number;
  teamsScheduled: number;
  weeks: number;
}

export class SeasonNotFoundError extends Error {
  constructor(seasonId: string) {
    super(`Season with ID '${seasonId}' not found`);
    this.name = 'SeasonNotFoundError';
  }
}

export class InvalidTeamsError extends Error {
  constructor(count: number) {
    super(`Expected 32 teams to generate schedule, got ${count}`);
    this.name = 'InvalidTeamsError';
  }
}

// services/scheduleGenerator/index.ts
export class ScheduleGeneratorService {
  constructor(
    private gameRepo: IGameRepository,
    private teamRepo: ITeamRepository,
    private seasonRepo: ISeasonRepository
  ) {}

  async generate(options: ScheduleGeneratorOptions): Promise<ScheduleResult> {
    const { seasonId, startDate } = options;

    // Validate season exists
    const season = await this.seasonRepo.findById(seasonId);
    if (!season) {
      throw new SeasonNotFoundError(seasonId);
    }

    // Get all teams
    const teams = await this.teamRepo.findAll();
    if (teams.length !== 32) {
      throw new InvalidTeamsError(teams.length);
    }

    // Generate games (delegated to private method)
    const games = this.createNFLSchedule(teams, seasonId, startDate);

    // Use transaction for atomic insert
    await this.gameRepo.transaction(async (tx) => {
      await this.gameRepo.createMany(games);
      await this.initializeTeamStats(tx, teams, seasonId);
    });

    return {
      gamesGenerated: games.length,
      teamsScheduled: teams.length,
      weeks: 17,
    };
  }

  private createNFLSchedule(teams: Team[], seasonId: string, startDate?: string): NewGame[] {
    // Scheduling logic (extracted from controller)
  }

  private async initializeTeamStats(tx: Transaction, teams: Team[], seasonId: string) {
    // Initialize stats for all teams
  }
}
```

**Source:** Error handling pattern from [Error handling for repository: exceptions or wrapping return value](https://softwareengineering.stackexchange.com/questions/422254/error-handling-for-repository-exceptions-or-wrapping-return-value) and repository best practices.

### Thin Controller Example

```typescript
// controllers/schedule/index.ts
import type { Request, Response } from 'express';
import { scheduleGeneratorService } from '@/services/scheduleGenerator';
import { SeasonNotFoundError, InvalidTeamsError } from '@/services/scheduleGenerator/types';
import { BadRequestError, NotFoundError } from '@/middleware/errorHandler';

export async function generateSchedule(req: Request, res: Response) {
  const { seasonId, startDate } = req.body;

  // Input validation
  if (!seasonId) {
    throw BadRequestError('Season ID is required');
  }

  try {
    const result = await scheduleGeneratorService.generate({ seasonId, startDate });

    res.json({
      success: true,
      data: {
        ...result,
        message: 'Schedule generated successfully',
      },
    });
  } catch (error) {
    // Map service errors to HTTP errors
    if (error instanceof SeasonNotFoundError) {
      throw NotFoundError(error.message);
    }
    if (error instanceof InvalidTeamsError) {
      throw BadRequestError(error.message);
    }
    throw error;
  }
}
```

**Source:** Pattern from [Understanding Layered Architecture in Express.js Backend](https://www.linkedin.com/pulse/understanding-layered-architecture-expressjs-backend-earic).

### Integration Test for Service Orchestration

```typescript
// services/scheduleGenerator/index.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { Database } from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { ScheduleGeneratorService } from './index';
import { DrizzleGameRepository } from '@/repositories/game/DrizzleGameRepository';
import { DrizzleTeamRepository } from '@/repositories/team/DrizzleTeamRepository';
import { DrizzleSeasonRepository } from '@/repositories/season/DrizzleSeasonRepository';

describe('ScheduleGeneratorService Integration', () => {
  let service: ScheduleGeneratorService;
  let db: ReturnType<typeof drizzle>;

  beforeEach(async () => {
    db = createTestDatabase();
    const gameRepo = new DrizzleGameRepository(db);
    const teamRepo = new DrizzleTeamRepository(db);
    const seasonRepo = new DrizzleSeasonRepository(db);

    service = new ScheduleGeneratorService(gameRepo, teamRepo, seasonRepo);
  });

  it('should generate complete 17-week schedule for 32 teams', async () => {
    // Setup: Create season and teams
    const season = await createTestSeason(db);
    await create32TestTeams(db);

    // Execute
    const result = await service.generate({ seasonId: season.id });

    // Verify
    expect(result.teamsScheduled).toBe(32);
    expect(result.gamesGenerated).toBe(272); // 16 games per team, 32 teams / 2 = 272 games
    expect(result.weeks).toBe(17);

    // Verify each team has exactly 16 games
    for (const team of teams) {
      const teamGames = await gameRepo.findByTeam(team.id, season.id);
      expect(teamGames.length).toBe(16);
    }
  });

  it('should fail when season does not exist', async () => {
    await expect(service.generate({ seasonId: 'nonexistent' })).rejects.toThrow(
      SeasonNotFoundError
    );
  });

  it('should use transaction for atomic insert', async () => {
    const season = await createTestSeason(db);
    await create32TestTeams(db);

    // Mock failing transaction
    const failingGameRepo = {
      ...gameRepo,
      transaction: async () => {
        throw new Error('Transaction failed');
      },
    };

    await expect(service.generate({ seasonId: season.id })).rejects.toThrow('Transaction failed');

    // Verify no games were created (transaction rolled back)
    const games = await gameRepo.findByWeek(1, season.id);
    expect(games.length).toBe(0);
  });
});
```

**Source:** Integration testing pattern from [Integration Tests with TypeScript](https://conradmugabe.medium.com/integration-tests-with-typescript-396b0162d0de) and [Vitest CI Integration](https://blog.csdn.net/gitblog_00571/article/details/151211695) (September 2025).

## State of the Art

| Old Approach                  | Current Approach               | When Changed        | Impact                                       |
| ----------------------------- | ------------------------------ | ------------------- | -------------------------------------------- |
| Business logic in controllers | Service layer extraction       | 2024-2025           | Improved testability, separation of concerns |
| Direct Drizzle in controllers | Repository pattern             | 2024-2025           | Testable data access, easier mocking         |
| Manual transaction handling   | Drizzle `db.transaction()` API | 2024                | Automatic rollback, safer transactions       |
| Generic error handling        | Specific error types           | 2024-2025           | Better debugging, proper HTTP status codes   |
| Large monolithic files        | SOLID-based decomposition      | Ongoing (2025-2026) | Maintainable code, easier to understand      |

**Deprecated/outdated:**

- **Barrel exports (`index.ts` re-exports):** Violates STYLE_GUIDE.md, use direct imports
- **Controllers > 200 lines:** Split into services or sub-controllers
- **Services > 150 lines:** Split by responsibility
- **Generic catch blocks:** Use specific error types

## Open Questions

### 1. Optimal Repository Granularity

**What we know:**

- Need repositories for major entities (Game, Team, Season, Player)
- Interface-based approach enables testing
- Drizzle ORM supports this pattern well

**What's unclear:**

- Should we have repositories for join tables (e.g., `TeamStats` has composite PK)?
- Should complex queries (e.g., playoff seeding with standings calculation) be in repositories or services?

**Recommendation:**

- Start with core entities (Game, Team, Season, Player)
- Create repositories for join tables only if they have complex business logic
- Complex queries involving joins go in **services**, not repositories (repositories are simple CRUD)

### 2. Testing Strategy for backgroundGameSimulation

**What we know:**

- File is 2,605 lines, needs to be split
- Contains worker orchestration, play execution, state management
- Has existing tests (14582 bytes)

**What's unclear:**

- How to test parallel worker execution without race conditions?
- Should we use fake timers for time-based tests?
- How to mock simulation speed variations?

**Recommendation:**

- Use Vitest's `vi.useFakeTimers()` for time-based tests
- Test worker orchestration independently from play execution
- Mock random number generation for deterministic tests (already seeded in production)

### 3. Maintaining API Compatibility During Refactoring

**What we know:**

- Strangler Fig pattern from ADR-001
- Phase 1 has 592 tests for safety net
- Atomic commits required

**What's unclear:**

- How long to maintain old API before deprecating?
- Should we use versioning in API routes?

**Recommendation:**

- Keep old API working for entire phase (2 weeks)
- No API versioning needed (internal backend refactoring only)
- Frontend continues working throughout refactoring
- Deprecate old API only after Phase 2 complete and verified

## Sources

### Primary (HIGH confidence)

- **[Drizzle ORM Official Documentation - Transactions](https://orm.drizzle.team/docs/transactions)** - Official transaction API documentation
- **[Repository Pattern in Nest.js with Drizzle ORM](https://medium.com/@vimulatus/repository-pattern-in-nest-js-with-drizzle-orm-e848aa75ecae)** - Practical Drizzle repository implementation
- **[Atomic Repositories in Clean Architecture and TypeScript](https://blog.sentry.io/atomic-repositories-in-clean-architecture-and-typescript/)** - October 2024, transaction handling in repositories
- **[Best Practices for Structuring an Express.js Project](https://dev.to/moibra/best-practices-for-structuring-an-expressjs-project-148i)** - February 2025, current best practices
- **[The Ultimate Guide to Drizzle ORM + PostgreSQL (2025 Edition)](https://dev.to/sameer_saleem/the-ultimate-guide-to-drizzle-orm-postgresql-2025-edition-22b)** - Comprehensive Drizzle guide
- **[STYLE_GUIDE.md](/Users/luizpansarini/Documents/Projetos/touchdown-foot/endzone-simulator/docs/STYLE_GUIDE.md)** - Project-specific architectural guidelines
- **[scheduleController/index.ts](/Users/luizpansarini/Documents/Projetos/touchdown-foot/endzone-simulator/packages/backend/src/controllers/scheduleController/index.ts)** - Current implementation (2,617 lines)
- **[backgroundGameSimulation.ts](/Users/luizpansarini/Documents/Projetos/touchdown-foot/endzone-simulator/packages/backend/src/services/backgroundGameSimulation.ts)** - Current implementation (2,605 lines)
- **[Database schema files](/Users/luizpansarini/Documents/Projetos/touchdown-foot/endzone-simulator/packages/backend/src/db/schema/)** - Drizzle schema definitions (games, teams, seasons, players)

### Secondary (MEDIUM confidence)

- **[Understanding Layered Architecture in Express.js Backend](https://www.linkedin.com/pulse/understanding-layered-architecture-expressjs-backend-earic)** - Layered architecture patterns
- **[Building Scalable Express.js Apps with Onion Architecture](https://javascript.plainenglish.io/the-onion-that-made-my-code-cry-building-scalable-express-js-apps-with-onion-architecture-441b13dbe997)** - November 2025, modern onion architecture
- **[Explain SOLID principles using JavaScript and TypeScript](https://blog.shams-nahid.com/solid-principles-using-javascript)** - April 2025, current SOLID applications
- **[How can I split a huge typescript file into smaller modules](https://stackoverflow.com/questions/72024840/how-can-i-split-a-huge-typescript-file-into-smaller-modules)** - File splitting strategies
- **[Implementing SOLID Principles in TypeScript](https://lakin-mohapatra.medium.com/implementing-solid-principles-in-typescript-f5a6d4dc7d58)** - SOLID implementation examples
- **[Unit testing NestJS with TypeORM in memory](https://dev.to/webeleon/unit-testing-nestjs-with-typeorm-in-memory-l6m)** - In-memory database testing patterns (adaptable to Drizzle)
- **[Integration Tests with TypeScript](https://conradmugabe.medium.com/integration-tests-with-typescript-396b0162d0de)** - Integration testing strategies

### Tertiary (LOW confidence)

- **[Using SQLite In-Memory During Unit Tests with NestJS](http://paulodutrainfo.com.br/using-sqlite-memory-during-unit-tests-nestjs)** - August 2024, practical in-memory SQLite implementation
- **[Brutally SOLID Typescript](https://itnext.io/brutally-solid-typescript-ba745585f440)** - SOLID principles in TypeScript
- **[Vitest 4 Adoption Guide](https://blog.logrocket.com/vitest-adoption-guide/)** - December 2025, Vitest best practices

## Metadata

**Confidence breakdown:**

- **Standard stack:** HIGH - Drizzle ORM is well-documented, official docs available, multiple community examples
- **Repository pattern:** HIGH - Official Drizzle documentation, multiple Medium articles, GitHub examples
- **Service layer extraction:** HIGH - 2025-2026 articles on Express.js architecture, layered patterns well-established
- **File splitting strategies:** MEDIUM - SOLID principles clear, but specific decomposition depends on codebase analysis
- **Testing patterns:** MEDIUM - In-memory SQLite standard, but Drizzle-specific patterns less documented than TypeORM

**Research date:** 2026-02-02
**Valid until:** 2026-03-04 (30 days - Drizzle ORM and Express.js patterns are stable, but check for new Drizzle releases)

**Next steps for planner:**

1. Create repository layer interfaces for core entities (Game, Team, Season, Player)
2. Extract schedule generation logic into ScheduleGeneratorService
3. Split backgroundGameSimulation into focused services (GameState, PlayExecution, WorkerOrchestration, TimeManagement)
4. Write repository unit tests with in-memory SQLite
5. Write service integration tests for orchestration
6. Refactor controllers to be thin HTTP layer
7. Maintain API compatibility throughout (Strangler Fig pattern)
