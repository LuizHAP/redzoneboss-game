# Testing Patterns

**Analysis Date:** 2024-12-02

## Test Framework

**Runner:**

- **Vitest** [Version: 1.6.0]
- Config: `[packages/frontend/vitest.config.ts]`, `[packages/backend/vitest.config.ts]`, `[packages/shared/vitest.config.ts]`

**Assertion Library:**

- **Vitest** built-in `expect`
- Extended with `@testing-library/jest-dom` for DOM assertions

**Run Commands:**

```bash
npm run test                    # Run all workspace tests
npm run test:backend           # Backend tests only
npm run test:frontend          # Frontend tests only
npm run test:e2e                # Playwright E2E tests
npm run test --workspace=@endzone/backend -- path/to/test.ts  # Run specific test file
```

## Test File Organization

**Location:**

- Components: Co-located with component (e.g., `packages/frontend/src/components/ui/Button/index.test.tsx`)
- Services: Co-located with service (e.g., `packages/backend/src/services/depthChart/index.test.ts`)
- Utilities: Separate test directory (e.g., `packages/shared/src/utils/validation.test.ts`)
- Setup: `packages/frontend/src/__tests__/setup.tsx`

**Naming:**

- Test files: `index.test.tsx` or `name.test.tsx`
- Test directories: `__tests__/` for component-specific tests

**Structure:**

```
ComponentName/
├── index.tsx
├── types.ts
└── index.test.tsx
```

## Test Structure

**Suite Organization:**

```typescript
describe('ComponentName', () => {
  describe('rendering', () => {
    it('should render correctly', () => {
      // Test implementation
    });
  });

  describe('user interactions', () => {
    it('should handle click events', () => {
      // Test implementation
    });
  });
});
```

**Patterns:**

- `describe` blocks for logical grouping
- `it` blocks for individual test cases
- `beforeEach` for test setup
- Clear, descriptive test names

## Mocking

**Framework:** **vi** (Vitest mocking utility)

**Patterns:**

```typescript
import { vi } from 'vitest';

// Mock functions
const mockFunction = vi.fn();
const mockService = vi.mock('./service');

// Mock modules
vi.mock('external-package', () => ({
  default: {
    method: vi.fn(),
  },
}));

// Mock timers
vi.useFakeTimers();

// Restore mocks after tests
afterEach(() => {
  vi.restoreAllMocks();
});
```

**What to Mock:**

- External API calls
- Database operations
- Time-dependent functions
- Browser APIs (window, document)

**What NOT to Mock:**

- Core React functionality
- Component rendering logic
- Business logic under test
- Internal utility functions

## Fixtures and Factories

**Test Data:**

```typescript
// Factory pattern for test data
const createPlayer = (
  id: string,
  name: string,
  position: string,
  ovr: number,
  depth: number = 1
): DepthChartPlayer => ({
  id,
  name,
  position,
  overallRating: ovr,
  depth,
  isStarter: depth === 1,
});

// Usage in tests
const players = [createPlayer('1', 'WR1', 'WR', 75, 1), createPlayer('2', 'WR2', 'WR', 90, 2)];
```

**Location:**

- Test-specific factories: Inline in test files
- Shared factories: `packages/frontend/src/__tests__/utils/`
- Backend test helpers: `packages/backend/src/tests/helpers/`

## Coverage

**Requirements:**

- **Threshold:** 80% across all metrics (statements, branches, functions, lines)
- **Provider:** v8 (built-in Vitest coverage)

**View Coverage:**

```bash
npm run test -- --coverage
```

**Configuration:**

```typescript
// vitest.config.ts
coverage: {
  provider: 'v8',
  reporter: ['text', 'json', 'html'],
  include: ['src/**/*.{ts,tsx}'],
  exclude: [
    'src/**/*.test.{ts,tsx}',
    'src/**/*.spec.{ts,tsx}',
    'src/routeTree.gen.ts',
    'src/main.tsx',
    'src/vite-env.d.ts',
  ],
  thresholds: {
    statements: 80,
    branches: 80,
    functions: 80,
    lines: 80,
  },
},
```

## Test Types

**Unit Tests:**

- Scope: Individual functions, components, services
- Focus: Isolated functionality
- Examples: `GameState.test.ts`, `Button.test.tsx`

**Integration Tests:**

- Scope: Multiple components/services working together
- Focus: Data flow between modules
- Examples: Controller tests with database operations

**E2E Tests:**

- Framework: Playwright
- Focus: User workflows through UI
- Not yet implemented in codebase

## Common Patterns

**Async Testing:**

```typescript
import { beforeEach, it, expect } from 'vitest';

it('should handle async operations', async () => {
  const result = await asyncFunction();
  expect(result).toBe('expected-value');
});

it('should handle promises', () => {
  return Promise.resolve('value').then((result) => {
    expect(result).toBe('value');
  });
});
```

**Component Testing:**

```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from './index';

describe('Button Component', () => {
  it('should render button with children', () => {
    render(<Button>Click me</Button>);

    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
  });

  it('should handle click events', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Clickable</Button>);

    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

**Service Testing:**

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { DepthChartService } from './index';

describe('DepthChartService', () => {
  let service: DepthChartService;

  beforeEach(() => {
    service = new DepthChartService();
  });

  it('should sort players by OVR', () => {
    const players = [
      { id: '1', name: 'Player1', overallRating: 75 },
      { id: '2', name: 'Player2', overallRating: 90 },
    ];

    const sorted = service.sortByOVR(players);
    expect(sorted[0].overallRating).toBe(90);
  });
});
```

## Frontend Test Setup

**Environment:**

- **jsdom** (browser-like environment)
- **Testing Library** for React component testing
- MSW for API mocking

**Setup File:**

```typescript
// packages/frontend/src/__tests__/setup.tsx
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeAll, afterAll, vi } from 'vitest';
import { server } from './mocks/server';

// Cleanup after each test
afterEach(() => {
  cleanup();
});

// Setup MSW
beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});

// Mock browser APIs
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});
```

## Backend Test Setup

**Environment:**

- Node.js environment
- In-memory database for tests
- Mock external services

**Test Helpers:**

```typescript
// packages/backend/src/tests/helpers/mockDatabase.ts
export const mockDatabase = {
  getUser: vi.fn(),
  saveUser: vi.fn(),
  // ... other database operations
};
```

## Best Practices

1. **Test first, then code**: Write tests before implementing features
2. **Keep tests simple**: Focus on one assertion per test
3. **Use descriptive names**: Test names should explain the scenario
4. **Mock external dependencies**: Use vi.mock for external packages
5. **Clean up after tests**: Reset mocks and clear state
6. **Test edge cases**: Include error scenarios and boundary conditions
7. **Maintain coverage**: Aim for 80%+ coverage threshold
8. **Update tests when refactoring**: Keep tests in sync with code changes

---

_Testing analysis: 2024-12-02_
