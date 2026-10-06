# Coding Conventions

**Analysis Date:** 2024-12-02

## Naming Patterns

**Files:**

- Components: `ComponentName/index.tsx` (e.g., `Button/index.tsx`)
- Test files: `ComponentName/index.test.tsx` (co-located with components)
- Services: `serviceName/index.ts` (e.g., `depthChart/index.ts`)
- Types: `types.ts` (in same directory as main module)
- Controllers: `controllerName/index.ts` (e.g., `userTeamController/index.ts`)

**Functions:**

- React components: PascalCase (e.g., `GamePlayContext`)
- Service methods: camelCase (e.g., `getUserTeam`, `updateDepthChart`)
- Utility functions: camelCase (e.g., `generateId`, `sortByOVR`)
- Constants: UPPER_SNAKE_CASE (e.g., `SIMULATION_SPEED`)

**Variables:**

- Local variables: camelCase (e.g., `gameState`, `userId`)
- Constants: UPPER_SNAKE_CASE (e.g., `MAX_PLAYERS`)
- Props: camelCase (e.g., `playerData`, `onSubmit`)
- State variables: camelCase (e.g., `isAuthenticated`, `currentTeam`)

**Types:**

- Interface names: PascalCase with suffix `Interface` (e.g., `PlayerInterface`)
- Type aliases: PascalCase with suffix `Type` (e.g., `SimulationSpeedType`)
- Enum names: PascalCase (e.g., `GamePhase`)
- Union types: PascalCase (e.g., `PlayResultType`)

## Code Style

**Formatting:**

- **Prettier** configuration enforced:
  - Semicolons: enabled
  - Trailing commas: es5
  - Single quotes: enabled
  - Print width: 100
  - Tab width: 2
  - Use tabs: false
  - Arrow parens: always
  - End of line: lf

**Linting:**

- **ESLint** with TypeScript support:
  - Environment: browser, es2022, node
  - Parser: @typescript-eslint/parser
  - Rules:
    - `no-unused-vars`: warn
    - `no-console`: off (console allowed)
    - `@typescript-eslint/no-unused-vars`: warn
    - `@typescript-eslint/explicit-function-return-type`: off
    - `@typescript-eslint/no-explicit-any`: warn

## Import Organization

**Order:**

1. Node.js built-ins (e.g., `import { promises } from 'fs'`)
2. External packages (e.g., `import { render } from '@testing-library/react'`)
3. Internal imports (e.g., `import { GameState } from '@/simulation/GameState'`)
4. Relative imports (e.g., `import { Button } from './index'`)

**Path Aliases:**

- `@/` → points to project root (packages/shared)
- Used consistently across all packages

**Import Styles:**

- Prefer named imports (e.g., `import { useState, useEffect } from 'react'`)
- Use namespace imports for utilities (e.g., `import * as utils from '@/utils'`)
- Avoid default imports unless necessary

## Error Handling

**Patterns:**

- Custom error classes: `NotFoundError`, `BadRequestError` (e.g., `packages/backend/src/middleware/errorHandler.ts`)
- Try-catch blocks for async operations
- Error propagation with custom error types
- HTTP error responses with status codes

**Controller Pattern:**

```typescript
export async function getUserTeam(req: Request, res: Response): Promise<void> {
  try {
    // Controller logic
    const { userId } = req.params;

    if (!userId) {
      throw BadRequestError('User ID is required');
    }

    // Business logic
    const result = await userService.getUserTeam(userId);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error instanceof CustomError) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message,
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }
}
```

## Logging

**Framework:** Console logging (no external logging library)

**Patterns:**

- Development logs: `console.log()` with descriptive messages
- Error logs: `console.error()` with error objects
- Debug logs: `console.debug()` for troubleshooting
- No production logging configuration detected

## Comments

**When to Comment:**

- Complex business logic explanations
- Algorithm implementations
- TODO items for future improvements
- Public API documentation (JSDoc)

**JSDoc/TSDoc:**

- Used for public functions and classes
- Includes `@param`, `@returns`, `@throws` where appropriate
- Example: `packages/backend/src/controllers/userTeamController/index.ts`

## Function Design

**Size:**

- Components: Max 200 lines
- Services: Max 150 lines
- Functions: Keep focused on single responsibility

**Parameters:**

- Max 3-4 parameters per function
- Use objects for multiple related parameters
- Optional parameters with clear defaults

**Return Values:**

- Prefer explicit return types
- Return consistent types (e.g., always return object or never)
- Use null/undefined for "not found" patterns

## Module Design

**Exports:**

- Named exports preferred over default exports
- Re-export types from shared package when possible
- Barrel files: Not used (NO BARREL RE-EXPORTS rule)

**Service Pattern:**

- Services as singletons (e.g., `depthChartService`)
- Factory functions for service creation
- Clear separation of concerns

## Component Design

**Structure:**

```
ComponentName/
├── index.tsx           # Main component
├── types.ts            # Types specific to component
├── index.test.tsx      # Tests
└── components/
    └── SubComponent/
        └── index.tsx
```

**Props:**

- Use interface for complex prop types
- Include JSDoc for complex prop objects
- Default props when applicable

**State Management:**

- React Context for global state
- Custom hooks for reusable state logic
- Local state for component-specific needs

---

_Convention analysis: 2024-12-02_
