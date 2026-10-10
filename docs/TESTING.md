# Testing Guide

This document describes the testing strategy and setup for the Endzone Simulator application.

## Overview

The project uses a comprehensive testing approach with:

- **Unit Tests**: Vitest for both backend and frontend
- **Component Tests**: React Testing Library for frontend components
- **E2E Tests**: Playwright for end-to-end testing
- **API Mocking**: MSW (Mock Service Worker) for consistent API mocking

## Test Structure

```
endzone-simulator/
├── packages/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── __tests__/           # Test setup and helpers
│   │   │   │   ├── setup.ts         # Test environment setup
│   │   │   │   └── helpers/         # Mock utilities
│   │   │   ├── controllers/
│   │   │   │   ├── *.ts             # Controller files
│   │   │   │   └── *.test.ts        # Controller tests
│   │   │   └── middleware/
│   │   │       ├── *.ts             # Middleware files
│   │   │       └── *.test.ts        # Middleware tests
│   │   └── vitest.config.ts
│   │
│   ├── website/
│   │   ├── app/, components/, lib/  # Site tests (Vitest project "site")
│   │   ├── game/                    # Game tests (Vitest project "game", with app/jogar/)
│   │   │   ├── __tests__/           # Test setup
│   │   │   │   ├── setup.tsx        # Test environment setup
│   │   │   │   ├── mocks/           # MSW handlers
│   │   │   │   └── utils/           # Render utilities
│   │   │   └── components/
│   │   │       ├── *.tsx            # Component files
│   │   │       └── *.test.tsx       # Component tests
│   │   └── vitest.config.ts
│   │
│   └── shared/
│       ├── src/
│       │   └── utils/
│       │       ├── *.ts             # Utility files
│       │       └── *.test.ts        # Utility tests
│       └── vitest.config.ts
│
└── tests/                            # E2E tests
    ├── mocks/                        # E2E mock handlers
    ├── *.spec.ts                     # Playwright test files
    └── playwright.config.ts
```

## Running Tests

### Unit Tests

```bash
# Run all unit tests
yarn test

# Run backend tests only
yarn test:backend

# Run the site's and the game's tests only
yarn test:website

# Run shared package tests
yarn test:shared

# Run tests in watch mode
yarn test:watch

# Run tests with coverage
yarn test:coverage
```

### E2E Tests

```bash
# Run all E2E tests
yarn test:e2e

# Run E2E tests with UI
yarn test:e2e:ui
```

## Writing Tests

### Backend Unit Tests

Backend tests use Vitest and mock Express request/response objects:

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createMockContext } from '../__tests__/helpers';
import { MyController } from './myController';

describe('MyController', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should handle request correctly', async () => {
    const { req, res, next } = createMockContext({
      params: { id: 'test-id' },
    });

    await MyController.getById(req, res, next);

    expect(res._status).toBe(200);
    expect(res._json.success).toBe(true);
  });
});
```

### Frontend Component Tests

Frontend tests use React Testing Library with MSW for API mocking:

```typescript
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MyComponent } from './MyComponent';

describe('MyComponent', () => {
  it('should render correctly', () => {
    render(<MyComponent />);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('should handle user interactions', async () => {
    const handleClick = vi.fn();
    render(<MyComponent onClick={handleClick} />);

    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalled();
  });
});
```

### E2E Tests

E2E tests use Playwright for browser automation:

```typescript
import { test, expect } from '@playwright/test';

test.describe('Feature', () => {
  test('should complete user flow', async ({ page }) => {
    await page.goto('/');
    await page.click('button');
    await expect(page).toHaveURL('/new-page');
  });
});
```

## Mock Data

### Backend Mocks

Mock data for backend tests is defined in `packages/backend/src/__tests__/helpers/mockDatabase.ts`:

```typescript
import { mockTeams, mockPlayers, mockStadiums } from '../__tests__/helpers';
```

### Frontend Mocks (MSW)

MSW handlers for the game's tests are in `packages/website/game/__tests__/mocks/handlers.ts`:

```typescript
import { server } from '@game/__tests__/mocks/server';
```

### E2E Mocks

E2E mock handlers are in `tests/mocks/handlers.ts` and provide realistic data for all API endpoints.

## Coverage Requirements

The project requires a minimum of 80% code coverage for:

- Statements
- Branches
- Functions
- Lines

Coverage reports are generated in each package's `coverage/` directory.

## CI/CD Integration

Tests are automatically run in GitHub Actions on:

- Push to `main` or `develop` branches
- Pull requests to `main` or `develop` branches

The CI pipeline runs:

1. Unit tests for all packages
2. E2E tests with Playwright
3. Lint and type checking

## Best Practices

1. **Test file location**: Place test files next to the files they test with `.test.ts(x)` extension
2. **Mock external dependencies**: Use MSW for API calls, vi.mock for modules
3. **Test isolation**: Each test should be independent and not rely on other tests
4. **Descriptive names**: Use clear, descriptive test names that explain what is being tested
5. **AAA pattern**: Follow Arrange-Act-Assert pattern in tests
6. **Clean up**: Use `beforeEach`/`afterEach` for setup and cleanup
7. **Coverage**: Aim for high coverage but focus on critical paths first
