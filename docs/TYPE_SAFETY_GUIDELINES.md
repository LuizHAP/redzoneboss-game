# Type Safety Guidelines

## Overview

This document establishes strict guidelines for avoiding `any` types and ensuring type safety across the Endzone Simulator codebase. All developers and AI assistants must follow these rules to maintain code quality and prevent runtime errors.

## Core Principles

### 1. Never Use `any`

- **FORBIDDEN**: `any` type in all production code
- **Exception**: Only in test files for mock objects when absolutely necessary, and only with clear documentation
- **Enforcement**: TypeScript strict mode + ESLint rules (future)

### 2. Leverage Shared Schemas

Always use Zod schemas from `@endzone/shared` for:

- API request/response types
- Database record types
- Form data validation
- External data sources

### 3. Database Operations

```typescript
// ✅ GOOD - Use proper Database type
import type { Database } from '../db/connection';
const db: Database = getDatabase();

// ❌ BAD - Casting to any
const db = getDatabase() as any;
```

### 4. API Controllers

```typescript
// ✅ GOOD - Use Zod inferred types
import { GameInput } from '@endzone/shared/schemas';

export async function createGame(req: Request, res: Response) {
  const gameData: GameInput = req.body;
  // Validation happens automatically with Zod
}
```

### 5. Component Props

```typescript
// ✅ GOOD - Explicit interface
interface PlayerCardProps {
  player: Player;
  onSelect?: (playerId: string) => void;
}

// ❌ BAD - any props
interface PlayerCardProps {
  player: any;
  onSelect?: any;
}
```

## When to Create New Types

### Use Zod Schemas When:

- Data comes from external sources (API, database, user input)
- Runtime validation is required
- Type needs to be shared across packages
- Data structure may change

### Use TypeScript Interfaces When:

- Internal component props
- Pure business logic types
- No validation needed
- Static data structures

## Common Patterns

### Database Records

```typescript
import { eq } from 'drizzle-orm';
import type { Database } from '../db/connection';

// ✅ Proper typing
export async function getGameById(db: Database, id: string) {
  return db.query.games.findFirst({
    where: eq(games.id, id),
  });
}
```

### API Responses

```typescript
import { GameSummaryInput } from '@endzone/shared/schemas';

export async function getGameSummary(gameId: string): Promise<GameSummaryInput> {
  const response = await fetch(`/api/games/${gameId}/summary`);
  return response.json();
}
```

### Player Stats Records

```typescript
import { PlayerStatsInput } from '@endzone/shared/schemas';

// ✅ Use specific record type
interface PlayerStatsRecord {
  playerId: string;
  gamesPlayed: number;
  touchdowns: number;
  passingYards: number;
  rushingYards: number;
  // ... other specific fields
}

function processStats(stats: PlayerStatsRecord): PlayerStatsRecord {
  return stats;
}

// ❌ Avoid generic records
function processStats(stats: Record<string, any>): Record<string, any> {
  return stats;
}
```

## Migration Examples

### Database Connection

```typescript
// BEFORE
const db = getDatabase() as any;

// AFTER
import type { Database } from '../db/connection';
const db: Database = getDatabase();
```

### Field Mappings

```typescript
// BEFORE
fieldGoalsMade: worker.homeStats.fieldGoalsMade as any,

// AFTER
fieldGoalsMade: worker.homeStats.fieldGoalsMade, // Remove 'as any'
```

### Migration Schema

```typescript
// BEFORE
const columns = new Map<string, any>();

// AFTER
interface ColumnDefinition {
  name?: string;
  type: string;
  nullable?: boolean;
  default?: unknown;
}
const columns = new Map<string, ColumnDefinition>();
```

## Enforcement

### TypeScript Configuration

The following settings are required in `tsconfig.base.json`:

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "exactOptionalPropertyTypes": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  }
}
```

### ESLint Rules (Future Implementation)

```json
{
  "@typescript-eslint/no-explicit-any": "error",
  "@typescript-eslint/no-unsafe-assignment": "error",
  "@typescript-eslint/no-unsafe-member-access": "error"
}
```

## FAQ

**Q: When should I use `unknown` instead of `any`?**
A: Use `unknown` for values of completely unknown type that require type guards or type assertions. `unknown` is type-safe; `any` is not.

**Q: What about third-party libraries without types?**
A: Create wrapper types or use type assertions only when necessary. Document the reasoning and consider contributing types upstream.

**Q: How to handle dynamic object keys?**
A: Use `Record<KeyType, ValueType>`, mapped types, or index signatures instead of `any`.

**Q: What if I need to bypass types temporarily?**
A: Use `// @ts-ignore` with detailed comments explaining why, and create a follow-up task to properly type the code.

## Implementation Checklist

When implementing these guidelines:

- [ ] No `any` types in production code
- [ ] All external data uses Zod schemas
- [ ] Database operations use proper Database types
- [ ] Components have explicit prop interfaces
- [ ] API responses use inferred types from schemas
- [ ] TypeScript strict mode enabled
- [ ] Tests pass with new typing
- [ ] Documentation updated for new types

## Related Documentation

- `docs/clean-code.md` - General clean code principles
- `docs/STYLE_GUIDE.md` - Component and file organization
- `packages/shared/src/schemas/` - Available Zod schemas
- `packages/backend/src/db/connection.ts` - Database type definitions
