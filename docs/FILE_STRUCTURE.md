# File Structure Guide

This document provides comprehensive guidelines for organizing files in the Endzone Simulator monorepo. Following these conventions ensures consistency, maintainability, and ease of navigation across the codebase.

## Current Implementation

The codebase currently uses the following organization:

- **Components**: Grouped by feature with barrel exports (e.g., `components/ui/index.ts`, `components/roster/index.ts`)
- **Hooks**: Centralized in `hooks/` with barrel export (`hooks/index.ts`)
- **Lib**: Utilities, auth, and configs in `lib/` with barrel export (`lib/index.ts`)
- **Shared Package**: Types, schemas, constants, and utils with barrel exports

**Available Barrel Imports:**

```typescript
// Import from barrel exports
import { Button, Card, Input } from '@/components/ui';
import { PlayerCard, RosterFilters } from '@/components/roster';
import { useAuth, useFranchise, useElectronAPI } from '@/hooks';
import { cn, env, AuthProvider, FranchiseProvider } from '@/lib';
import { Team, Player, ROSTER_LIMITS } from '@endzone/shared';
```

## Table of Contents

1. [Overview](#overview)
2. [Naming Conventions](#naming-conventions)
3. [Folder Structure Patterns](#folder-structure-patterns)
4. [Component Organization](#component-organization)
5. [Utility Organization](#utility-organization)
6. [Service Organization](#service-organization)
7. [Import/Export Patterns](#importexport-patterns)
8. [Adding New Files](#adding-new-files)
9. [Examples](#examples)
10. [Co-located Files Pattern](#co-located-files-pattern)
11. [SOLID Principles in Frontend Architecture](#solid-principles-in-frontend-architecture)
12. [Validation Rules](#validation-rules)
13. [Quick Reference](#quick-reference)
14. [Files Requiring SOLID Refactoring](#files-requiring-solid-refactoring)

---

## Overview

This project uses a modular folder-based organization pattern where related files are grouped together in dedicated folders. Each module contains an `index.ts` (or `index.tsx` for React components) file that serves as the public API for that module.

### Project Structure

```
endzone-simulator/
├── packages/
│   ├── frontend/          # React Vite application with Electron support
│   │   └── src/
│   │       ├── components/    # UI and feature components
│   │       ├── hooks/         # Custom React hooks
│   │       ├── lib/           # Utilities, contexts, and configurations
│   │       ├── routes/        # TanStack Router pages
│   │       └── __tests__/     # Test utilities and mocks
│   ├── backend/           # Express.js API server
│   │   └── src/
│   │       ├── controllers/   # Route handlers
│   │       ├── routes/        # Express route definitions
│   │       ├── services/      # Business logic
│   │       ├── simulation/    # Game simulation engine
│   │       ├── db/            # Database schemas and migrations
│   │       ├── middleware/    # Express middleware
│   │       └── lib/           # Shared utilities
│   └── shared/            # Shared types, schemas, and utilities
│       └── src/
│           ├── types/         # TypeScript interfaces
│           ├── schemas/       # Zod validation schemas
│           ├── constants/     # Application constants
│           └── utils/         # Shared utility functions
├── docs/                  # Documentation files
└── tests/                 # End-to-end tests (Playwright)
```

---

## Naming Conventions

### Folders

| Type              | Convention  | Example                        |
| ----------------- | ----------- | ------------------------------ |
| Component folders | camelCase   | `button/`, `playerCard/`       |
| Feature folders   | camelCase   | `dashboard/`, `franchise/`     |
| Utility folders   | camelCase   | `formatters/`, `validators/`   |
| Service folders   | camelCase   | `userSync/`, `gameSimulation/` |
| Test folders      | `__tests__` | `__tests__/`                   |

### Files

| Type                | Convention       | Example                          |
| ------------------- | ---------------- | -------------------------------- |
| React Components    | PascalCase.tsx   | `Button.tsx`, `PlayerCard.tsx`   |
| Index files (React) | index.tsx        | `index.tsx`                      |
| Index files (TS)    | index.ts         | `index.ts`                       |
| Style files         | index.styles.ts  | `index.styles.ts`                |
| Test files          | index.test.ts(x) | `index.test.tsx`                 |
| Type definitions    | index.types.ts   | `index.types.ts`                 |
| Utilities           | camelCase.ts     | `formatters.ts`, `validators.ts` |
| Services            | camelCase.ts     | `userSyncService.ts`             |
| Constants           | camelCase.ts     | `app.ts`, `gameConfig.ts`        |

---

## Folder Structure Patterns

### React Component Pattern

For React components, use the following structure:

```
componentName/
├── index.tsx           # Main component export (public API)
├── ComponentName.tsx   # Component implementation
├── index.styles.ts     # Styled components / CSS-in-JS (optional)
├── index.types.ts      # Component-specific types (optional)
└── index.test.tsx      # Component tests
```

**Example - Button Component:**

```
button/
├── index.tsx           # export { Button, buttonVariants } from './Button';
├── Button.tsx          # Main Button component implementation
├── index.styles.ts     # Button variants and styles
├── index.types.ts      # ButtonProps interface
└── index.test.tsx      # Button component tests
```

### Utility Pattern

For utility modules, use the following structure:

```
utilityName/
├── index.ts            # Main export file (public API)
├── utilityName.ts      # Implementation
└── index.test.ts       # Tests
```

**Example - Formatters Utility:**

```
formatters/
├── index.ts            # export { formatCurrency, formatDate } from './formatters';
├── formatters.ts       # Implementation of formatting functions
└── index.test.ts       # Formatter tests
```

### Service Pattern

For services and business logic modules:

```
serviceName/
├── index.ts            # Main export file (public API)
├── serviceName.ts      # Service implementation
├── index.types.ts      # Service-specific types
└── index.test.ts       # Service tests
```

**Example - User Sync Service:**

```
userSync/
├── index.ts            # export { syncUserFromSupabase, UserSyncService };
├── userSyncService.ts  # Service implementation
├── index.types.ts      # SyncResult, SyncOptions interfaces
└── index.test.ts       # Service tests
```

### Feature Module Pattern

For larger feature modules (groups of related components):

```
featureName/
├── index.ts                    # Barrel export for all public components
├── FeatureComponent1/          # Individual component folders
│   ├── index.tsx
│   ├── FeatureComponent1.tsx
│   └── index.test.tsx
├── FeatureComponent2/
│   ├── index.tsx
│   ├── FeatureComponent2.tsx
│   └── index.test.tsx
└── hooks/                      # Feature-specific hooks (optional)
    └── useFeatureHook.ts
```

---

## Component Organization

### UI Components (packages/frontend/src/components/ui/)

Reusable, design-system components that are not tied to specific features.

```
ui/
├── index.ts                # Barrel export for all UI components
├── button/
│   ├── index.tsx
│   ├── Button.tsx
│   └── index.test.tsx
├── card/
│   ├── index.tsx
│   ├── Card.tsx
│   └── index.test.tsx
├── input/
│   ├── index.tsx
│   ├── Input.tsx
│   └── index.test.tsx
└── ... (other UI components)
```

### Feature Components (packages/frontend/src/components/{feature}/)

Components that are specific to a feature or domain.

```
components/
├── dashboard/
│   ├── index.ts
│   ├── franchiseOverview/
│   ├── quickActions/
│   ├── rosterSummary/
│   ├── salaryCapStatus/
│   └── seasonProgress/
├── franchise/
│   ├── index.ts
│   ├── teamCard/
│   ├── teamDetailsModal/
│   └── franchiseFilters/
├── roster/
│   ├── index.ts
│   ├── playerCard/
│   ├── playerDetailsModal/
│   └── rosterFilters/
└── ... (other feature folders)
```

---

## Utility Organization

### Library Utilities (packages/frontend/src/lib/)

```
lib/
├── index.ts                # Main barrel export
├── utils/
│   ├── index.ts
│   ├── cn.ts               # Tailwind class merger utility
│   └── index.test.ts
├── auth/
│   ├── index.tsx
│   ├── AuthProvider.tsx
│   ├── index.types.ts
│   └── index.test.tsx
├── supabase/
│   ├── index.ts
│   └── supabaseClient.ts
└── env/
    ├── index.ts
    └── env.ts
```

### Shared Utilities (packages/shared/src/utils/)

```
utils/
├── index.ts                # Barrel export
├── format/
│   ├── index.ts
│   ├── format.ts
│   └── index.test.ts
└── validation/
    ├── index.ts
    ├── validation.ts
    └── index.test.ts
```

---

## Service Organization

### Backend Services (packages/backend/src/services/)

```
services/
├── index.ts                    # Barrel export
├── userSync/
│   ├── index.ts
│   ├── userSyncService.ts
│   ├── index.types.ts
│   └── index.test.ts
└── gameSimulation/
    ├── index.ts
    ├── simulationService.ts
    ├── index.types.ts
    └── index.test.ts
```

---

## Import/Export Patterns

### Barrel Exports (index.ts/index.tsx)

Every folder should have an index file that exports the public API:

```typescript
// components/ui/button/index.tsx
export { Button, buttonVariants } from './Button';
export type { ButtonProps } from './Button';
```

```typescript
// components/ui/index.ts
export { Button, buttonVariants, type ButtonProps } from './button';
export { Card, CardHeader, CardContent } from './card';
export { Input, type InputProps } from './input';
// ... other exports
```

### Import Patterns

Use path aliases for clean imports:

```typescript
// Frontend - use @/ alias
import { Button, Card, Input } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';

// Shared package - use @endzone/shared
import { Team, Player } from '@endzone/shared';
import { ROSTER_LIMITS, SALARY_CAP } from '@endzone/shared';
```

### Avoid Deep Imports

```typescript
// BAD - Deep import
import { Button } from '@/components/ui/button/Button';

// GOOD - Import from index
import { Button } from '@/components/ui';
```

### Type Exports

Always use explicit type exports for TypeScript interfaces:

```typescript
// Exporting types
export type { ButtonProps } from './Button';
export type { PlayerData, TeamData } from './types';

// Or inline with components
export { Button, type ButtonProps } from './Button';
```

---

## Adding New Files

### Adding a New Component

1. **Create the folder** using camelCase:

   ```
   mkdir -p packages/frontend/src/components/ui/tooltip
   ```

2. **Create the component file** using PascalCase:

   ```typescript
   // packages/frontend/src/components/ui/tooltip/Tooltip.tsx
   import * as React from 'react';

   export interface TooltipProps {
     content: string;
     children: React.ReactNode;
   }

   export function Tooltip({ content, children }: TooltipProps) {
     return (
       <div className="relative">
         {children}
         <span className="tooltip">{content}</span>
       </div>
     );
   }
   ```

3. **Create the index file**:

   ```typescript
   // packages/frontend/src/components/ui/tooltip/index.tsx
   export { Tooltip, type TooltipProps } from './Tooltip';
   ```

4. **Add to parent barrel export**:

   ```typescript
   // packages/frontend/src/components/ui/index.ts
   // ... existing exports
   export { Tooltip, type TooltipProps } from './tooltip';
   ```

5. **Create tests**:

   ```typescript
   // packages/frontend/src/components/ui/tooltip/index.test.tsx
   import { render, screen } from '@testing-library/react';
   import { Tooltip } from './Tooltip';

   describe('Tooltip', () => {
     it('renders children and content', () => {
       render(<Tooltip content="Help text">Hover me</Tooltip>);
       expect(screen.getByText('Hover me')).toBeInTheDocument();
     });
   });
   ```

### Adding a New Utility

1. **Create the folder**:

   ```
   mkdir -p packages/shared/src/utils/dateHelpers
   ```

2. **Create the utility file**:

   ```typescript
   // packages/shared/src/utils/dateHelpers/dateHelpers.ts
   export function formatGameDate(date: Date): string {
     return date.toLocaleDateString('en-US', {
       weekday: 'short',
       month: 'short',
       day: 'numeric',
     });
   }
   ```

3. **Create the index file**:

   ```typescript
   // packages/shared/src/utils/dateHelpers/index.ts
   export { formatGameDate } from './dateHelpers';
   ```

4. **Add to parent barrel export**:
   ```typescript
   // packages/shared/src/utils/index.ts
   export * from './format';
   export * from './validation';
   export * from './dateHelpers';
   ```

### Adding a New Service

1. **Create the folder**:

   ```
   mkdir -p packages/backend/src/services/teamStats
   ```

2. **Create service files**:

   ```typescript
   // packages/backend/src/services/teamStats/index.types.ts
   export interface TeamStatsResult {
     wins: number;
     losses: number;
     pointsFor: number;
     pointsAgainst: number;
   }

   // packages/backend/src/services/teamStats/teamStatsService.ts
   import type { TeamStatsResult } from './index.types';

   export async function getTeamStats(teamId: string): Promise<TeamStatsResult> {
     // Implementation
   }

   // packages/backend/src/services/teamStats/index.ts
   export { getTeamStats } from './teamStatsService';
   export type { TeamStatsResult } from './index.types';
   ```

3. **Add to parent barrel export**:
   ```typescript
   // packages/backend/src/services/index.ts
   export * from './userSync';
   export * from './teamStats';
   ```

---

## Examples

### Before and After: Component Organization

**Before (Flat Structure):**

```
components/
├── Button.tsx
├── Button.test.tsx
├── Card.tsx
├── Card.test.tsx
├── PlayerCard.tsx
├── PlayerCard.test.tsx
└── PlayerDetailsModal.tsx
```

**After (Modular Structure):**

```
components/
├── ui/
│   ├── index.ts
│   ├── button/
│   │   ├── index.tsx
│   │   ├── Button.tsx
│   │   └── index.test.tsx
│   └── card/
│       ├── index.tsx
│       ├── Card.tsx
│       └── index.test.tsx
└── roster/
    ├── index.ts
    ├── playerCard/
    │   ├── index.tsx
    │   ├── PlayerCard.tsx
    │   └── index.test.tsx
    └── playerDetailsModal/
        ├── index.tsx
        ├── PlayerDetailsModal.tsx
        └── index.test.tsx
```

### Before and After: Import Statements

**Before:**

```typescript
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { PlayerCard } from '../components/PlayerCard';
```

**After:**

```typescript
import { Button, Card } from '@/components/ui';
import { PlayerCard } from '@/components/roster';
```

---

## Co-located Files Pattern

Each module folder can contain multiple related files:

| File                               | Purpose                                |
| ---------------------------------- | -------------------------------------- |
| `index.tsx` / `index.ts`           | Main export file (public API)          |
| `ComponentName.tsx`                | Main component implementation          |
| `index.styles.ts`                  | Styled components or CSS-in-JS styles  |
| `index.types.ts`                   | TypeScript interfaces and types        |
| `index.test.tsx` / `index.test.ts` | Unit tests                             |
| `index.stories.tsx`                | Storybook stories (if using Storybook) |

---

## SOLID Principles in Frontend Architecture

The frontend codebase follows SOLID principles to ensure maintainability, testability, and scalability. This section outlines how these principles apply specifically to the `packages/frontend` directory structure.

### Single Responsibility Principle (SRP)

**Each file should have one and only one reason to change.**

While the codebase uses barrel exports (`index.ts`) for convenient imports, the actual implementation files must follow the Single Responsibility Principle. This means:

1. **Separate concerns into individual files** - Don't combine unrelated logic in a single file
2. **Each function/component should do one thing well** - If a function does multiple things, split it
3. **Types, constants, utilities, and components should be in separate files**

#### Current Pattern vs. SOLID Pattern

**Current Pattern (Barrel Export with Mixed Concerns - AVOID):**

```typescript
// ❌ BAD: lib/auth.tsx (contains types + context + provider + hooks + auth methods)
export interface AuthState { ... }
export interface AuthContextValue { ... }
export const AuthContext = createContext<AuthContextValue>(...);
export function AuthProvider({ children }) { ... }
export function useAuth() { ... }
export async function signUp() { ... }
export async function signIn() { ... }
export async function signOut() { ... }
```

**SOLID Pattern (Single Responsibility - RECOMMENDED):**

```
lib/auth/
├── index.ts                # Barrel export (public API only)
├── authTypes.ts            # Type definitions only
├── authContext.ts          # Context creation only
├── AuthProvider.tsx        # Provider component only
├── useAuth.ts              # Hook implementation only
├── authService.ts          # Auth methods (signUp, signIn, signOut)
├── authUtils.ts            # Utility functions (if any)
└── index.test.ts           # Tests
```

```typescript
// ✅ GOOD: lib/auth/authTypes.ts
export interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
}

export interface AuthContextValue extends AuthState {
  signUp: (email: string, password: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}
```

```typescript
// ✅ GOOD: lib/auth/authService.ts
import { supabase } from '../supabase';
import type { AuthState } from './authTypes';

export async function signUp(email: string, password: string): Promise<void> {
  // Implementation
}

export async function signIn(email: string, password: string): Promise<void> {
  // Implementation
}

export async function signOut(): Promise<void> {
  // Implementation
}
```

```typescript
// ✅ GOOD: lib/auth/index.ts (barrel export)
export { AuthProvider } from './AuthProvider';
export { useAuth } from './useAuth';
export type { AuthState, AuthContextValue } from './authTypes';
```

### File Separation Guidelines for Frontend

#### Components (packages/frontend/src/components/)

Each component folder should contain separate files for:

| File                         | Purpose                     | Single Responsibility       |
| ---------------------------- | --------------------------- | --------------------------- |
| `ComponentName.tsx`          | Component JSX/rendering     | UI rendering only           |
| `ComponentName.types.ts`     | TypeScript interfaces       | Type definitions only       |
| `ComponentName.styles.ts`    | Styled-components/CSS-in-JS | Styling only                |
| `ComponentName.utils.ts`     | Helper functions            | Data transformations only   |
| `ComponentName.constants.ts` | Constants/config            | Configuration values only   |
| `useComponentName.ts`        | Custom hook                 | State management/logic only |
| `ComponentName.test.tsx`     | Tests                       | Testing only                |
| `index.tsx`                  | Barrel export               | Re-exports only             |

**Example - Splitting a Large Component:**

```
// Before: PlayerPerformance.tsx (437 lines - VIOLATES SRP)
// Contains: types, constants, data transformations, filtering, sorting, rendering

// After: playerPerformance/
├── index.tsx                         # export { PlayerPerformance } from './PlayerPerformance'
├── PlayerPerformance.tsx             # Main component (rendering only)
├── PlayerPerformance.types.ts        # PlayerPerformanceProps, PlayerStat interfaces
├── PlayerPerformance.constants.ts    # POSITION_GROUPS, POSITION_GROUP_MAPPING
├── PlayerPerformance.utils.ts        # transformPlayerData, calculateAverages
├── usePlayerPerformanceFilters.ts    # Filter state management hook
└── PlayerPerformance.test.tsx        # Tests
```

#### Library Files (packages/frontend/src/lib/)

Large context files should be split following this pattern:

```
lib/
├── auth/
│   ├── index.ts              # Barrel export
│   ├── authTypes.ts          # Interfaces and types
│   ├── authContext.ts        # Context creation
│   ├── AuthProvider.tsx      # Provider component
│   ├── useAuth.ts            # Custom hook
│   └── authService.ts        # Auth methods
├── franchise/
│   ├── index.ts              # Barrel export
│   ├── franchiseTypes.ts     # Interfaces and types
│   ├── franchiseContext.ts   # Context creation
│   ├── FranchiseProvider.tsx # Provider component
│   ├── useFranchise.ts       # Custom hook
│   ├── franchiseService.ts   # API calls
│   └── franchiseStorage.ts   # Persistence logic
└── gamePlay/
    ├── index.ts              # Barrel export
    ├── gamePlayTypes.ts      # GameState, GameAction types
    ├── gamePlayContext.ts    # Context creation
    ├── GamePlayProvider.tsx  # Provider component
    ├── useGamePlay.ts        # Custom hook
    ├── gamePlayReducer.ts    # State reducer
    └── gamePlayActions.ts    # Action handlers
```

### When to Split a File

Split a file when ANY of these conditions apply:

1. **File exceeds 200-300 lines** - Large files are harder to maintain
2. **File contains multiple exported types/interfaces** - Create a `.types.ts` file
3. **File contains hardcoded constants/mappings** - Create a `.constants.ts` file
4. **File contains utility functions** - Create a `.utils.ts` file
5. **File combines data fetching with rendering** - Create a custom hook
6. **File has multiple state management concerns** - Split into separate hooks
7. **File contains styling logic** - Create a `.styles.ts` file

### Benefits of SOLID File Structure

1. **Easier Testing** - Test individual functions/components in isolation
2. **Better Code Navigation** - Find specific logic quickly by file name
3. **Reduced Merge Conflicts** - Smaller files = fewer conflicts
4. **Improved Reusability** - Utils and types can be imported independently
5. **Clearer Dependencies** - Explicit imports show relationships
6. **Better IDE Performance** - Smaller files load faster
7. **Easier Code Reviews** - Reviewers can focus on specific concerns

### Migration Strategy for Existing Files

When refactoring existing large files:

1. **Start with types** - Extract interfaces to a `.types.ts` file
2. **Extract constants** - Move constants to a `.constants.ts` file
3. **Extract utilities** - Move pure functions to a `.utils.ts` file
4. **Extract hooks** - Move stateful logic to custom hook files
5. **Update barrel export** - Ensure index.ts re-exports everything needed
6. **Update imports** - Keep imports pointing to barrel export (no breaking changes)
7. **Add tests** - Write tests for each extracted file

---

## Validation Rules

To maintain consistency, consider these guidelines:

1. **Every folder must have an index file** that serves as the public API
2. **Never import from internal files directly** - always use the index
3. **Keep related files together** - tests, types, and styles should be co-located
4. **Use path aliases** instead of relative paths for cross-module imports
5. **Export types explicitly** using `export type { ... }`
6. **Follow naming conventions** consistently across the codebase
7. **Follow Single Responsibility Principle** - each file should have one reason to change
8. **Split files exceeding 200-300 lines** - break into smaller, focused files

---

## Quick Reference

| What you're adding    | Where to put it                                  | File naming             |
| --------------------- | ------------------------------------------------ | ----------------------- |
| Reusable UI component | `frontend/src/components/ui/componentName/`      | `ComponentName.tsx`     |
| Feature component     | `frontend/src/components/feature/componentName/` | `ComponentName.tsx`     |
| Custom hook           | `frontend/src/hooks/hookName/`                   | `useHookName.ts`        |
| Frontend utility      | `frontend/src/lib/utilityName/`                  | `utilityName.ts`        |
| Shared type           | `shared/src/types/`                              | `domain.ts`             |
| Shared schema         | `shared/src/schemas/`                            | `domain.ts`             |
| Shared utility        | `shared/src/utils/utilityName/`                  | `utilityName.ts`        |
| Backend service       | `backend/src/services/serviceName/`              | `serviceNameService.ts` |
| Backend controller    | `backend/src/controllers/`                       | `domainController.ts`   |
| API route             | `backend/src/routes/`                            | `domain.ts`             |

---

## Files Requiring SOLID Refactoring

The following files in `packages/frontend` currently violate the Single Responsibility Principle and should be refactored:

### High Priority (>400 lines)

| File                                         | Lines | Issues                             | Recommended Split                                           |
| -------------------------------------------- | ----- | ---------------------------------- | ----------------------------------------------------------- |
| `lib/gamePlay.tsx`                           | 500+  | Context + logic + hooks + state    | 6+ files (types, context, provider, hook, reducer, actions) |
| `components/schedule/PlayoffBracket.tsx`     | 469   | Fetch + state + render             | 3-4 files (fetcher, seeding display, visualization, hook)   |
| `components/standings/PlayerPerformance.tsx` | 437   | Filter + sort + render + constants | 4 files (table, utils, constants, hook)                     |
| `components/roster/PlayerDetailsModal.tsx`   | 437   | Container + fetch + form + display | 3 files (modal, content, hook)                              |
| `components/standings/TeamComparison.tsx`    | 436   | Fetch + filter + compare + display | 4 files (selector, comparison, hook, types)                 |
| `lib/auth.tsx`                               | 340   | Context + auth logic + types       | 5 files (types, context, provider, hook, service)           |
| `lib/franchise.tsx`                          | 300+  | Context + API + storage + types    | 5 files (types, context, provider, hook, service)           |

### Medium Priority (300-400 lines)

| File                                           | Lines | Issues                                | Recommended Split                           |
| ---------------------------------------------- | ----- | ------------------------------------- | ------------------------------------------- |
| `components/schedule/ScheduleView.tsx`         | 391   | Fetch + filter + sort + render        | 3 files (table, filters, hook)              |
| `components/live-game-ui/TacticalPrompts.tsx`  | 358   | Render + config (hard-coded)          | 3 files (prompt, config, controls)          |
| `components/live-game-ui/PlayerStatsPanel.tsx` | 357   | Multiple stat displays + tabs         | 4 files (tab, home stats, away stats, hook) |
| `components/standings/GameRecords.tsx`         | 347   | Fetch + filter + table + calculations | 3 files (table, utils, hook)                |

### Refactoring Priority Order

1. **Phase 1**: Split `lib/` context files (auth, franchise, gamePlay) - highest impact
2. **Phase 2**: Split large component files (>400 lines)
3. **Phase 3**: Split medium component files (300-400 lines)
4. **Phase 4**: Extract shared constants and utilities across components

---

## Need Help?

If you're unsure where to place a file or how to structure a new module, refer to existing similar modules in the codebase. The patterns shown in this guide are based on the established conventions in this project.
