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
11. [SOLID Principles in File Architecture](#solid-principles-in-file-architecture)
12. [Validation Rules](#validation-rules)
13. [Quick Reference](#quick-reference)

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

| Type | Convention | Example |
|------|------------|---------|
| Component folders | camelCase | `button/`, `playerCard/` |
| Feature folders | camelCase | `dashboard/`, `franchise/` |
| Utility folders | camelCase | `formatters/`, `validators/` |
| Service folders | camelCase | `userSync/`, `gameSimulation/` |
| Test folders | `__tests__` | `__tests__/` |

### Files

| Type | Convention | Example |
|------|------------|---------|
| React Components | PascalCase.tsx | `Button.tsx`, `PlayerCard.tsx` |
| Index files (React) | index.tsx | `index.tsx` |
| Index files (TS) | index.ts | `index.ts` |
| Style files | index.styles.ts | `index.styles.ts` |
| Test files | index.test.ts(x) | `index.test.tsx` |
| Type definitions | index.types.ts | `index.types.ts` |
| Utilities | camelCase.ts | `formatters.ts`, `validators.ts` |
| Services | camelCase.ts | `userSyncService.ts` |
| Constants | camelCase.ts | `app.ts`, `gameConfig.ts` |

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

| File | Purpose |
|------|---------|
| `index.tsx` / `index.ts` | Main export file (public API) |
| `ComponentName.tsx` | Main component implementation |
| `index.styles.ts` | Styled components or CSS-in-JS styles |
| `index.types.ts` | TypeScript interfaces and types |
| `index.test.tsx` / `index.test.ts` | Unit tests |
| `index.stories.tsx` | Storybook stories (if using Storybook) |

---

## SOLID Principles in File Architecture

This project follows SOLID principles to ensure maintainable, scalable, and testable code. While barrel exports (`index.ts`) provide convenient access to modules, **each individual file must have a single, clear responsibility**.

### Single Responsibility Principle (SRP)

Each file should have **one reason to change**. This means:

#### ✅ Good: One Component Per File

```typescript
// PlayerCard.tsx - Only handles PlayerCard component
export interface PlayerCardProps {
  player: Player;
  onClick?: () => void;
  compact?: boolean;
}

export function PlayerCard({ player, onClick, compact }: PlayerCardProps) {
  // Component implementation
}
```

#### ❌ Bad: Multiple Components in One File

```typescript
// Bad: Multiple components with different responsibilities
export function PlayerCard() { /* ... */ }
export function PlayerList() { /* ... */ }
export function PlayerStats() { /* ... */ }
```

### File Responsibility Guidelines

| File Type | Single Responsibility |
|-----------|----------------------|
| Component file (`.tsx`) | One React component with its directly related types |
| Hook file (`.ts`) | One custom hook with its helper functions |
| Utility file (`.ts`) | One utility function or a set of tightly related functions |
| Type file (`.types.ts`) | Types for a single module/domain |
| Service file (`.ts`) | One service class/function set for a specific domain |
| Test file (`.test.ts`) | Tests for a single module |

### Barrel Exports vs Individual Files

**Barrel exports (`index.ts`)** aggregate exports for clean imports, but they are NOT the primary unit of responsibility:

```
playerCard/
├── index.tsx          # Re-exports from PlayerCard.tsx (aggregation only)
├── PlayerCard.tsx     # SINGLE RESPONSIBILITY: PlayerCard component
├── PlayerCard.types.ts # SINGLE RESPONSIBILITY: PlayerCard types (optional)
└── PlayerCard.test.tsx # SINGLE RESPONSIBILITY: PlayerCard tests
```

The `index.tsx` file should ONLY re-export, never contain implementation:

```typescript
// index.tsx - ONLY re-exports
export { PlayerCard, type PlayerCardProps } from './PlayerCard';
```

### Open/Closed Principle (OCP)

Components should be **open for extension but closed for modification**:

```typescript
// ✅ Good: Extensible through props
interface ButtonProps {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export function Button({ variant = 'primary', size = 'md', children }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }))}>{children}</button>;
}
```

### Interface Segregation Principle (ISP)

Keep interfaces small and focused:

```typescript
// ✅ Good: Specific, focused interfaces
interface PlayerCardProps {
  player: Player;
  onClick?: () => void;
}

interface PlayerDetailsModalProps {
  player: Player;
  isOpen: boolean;
  onClose: () => void;
}

// ❌ Bad: Large, unfocused interface
interface PlayerComponentProps {
  player: Player;
  onClick?: () => void;
  isOpen?: boolean;
  onClose?: () => void;
  onEdit?: () => void;
  // ... many more optional props
}
```

### Dependency Inversion Principle (DIP)

Depend on abstractions (props, context) rather than concrete implementations:

```typescript
// ✅ Good: Depends on abstraction via context
function PlayerCard({ player }: PlayerCardProps) {
  const { selectedFranchise } = useFranchise(); // Abstraction via hook
  // ...
}

// ❌ Bad: Direct dependency on concrete implementation
import { franchiseState } from './globalState'; // Concrete dependency
function PlayerCard() {
  const franchise = franchiseState.get();
  // ...
}
```

### Applying SOLID to Different File Types

#### Components

```
components/roster/
├── index.ts                    # Barrel export (aggregation)
├── PlayerCard.tsx              # SRP: Player card display
├── PlayerDetailsModal.tsx      # SRP: Player details modal
├── RosterFilters.tsx           # SRP: Roster filtering UI
└── RosterFilters.types.ts      # SRP: Filter-related types
```

#### Hooks

```
hooks/
├── index.ts                    # Barrel export
├── useElectron.ts              # SRP: Electron API interactions
├── useGameState.ts             # SRP: Game state management
└── useLocalStorage.ts          # SRP: Local storage persistence
```

#### Services

```
services/
├── index.ts                    # Barrel export
├── authService.ts              # SRP: Authentication operations
├── gameService.ts              # SRP: Game-related operations
└── playerService.ts            # SRP: Player-related operations
```

### When to Split Files

Split a file when:

1. **It has multiple classes/components** - Each should be in its own file
2. **It's longer than ~200-300 lines** - Consider extracting related logic
3. **It handles multiple unrelated concerns** - Separate by responsibility
4. **Testing becomes complex** - Smaller files are easier to test
5. **Multiple developers frequently modify it** - Reduces merge conflicts

### SOLID Checklist for New Files

Before creating a new file, ask:

- [ ] Does this file have a single, clear responsibility?
- [ ] Is the file name descriptive of its responsibility?
- [ ] Are the exported interfaces small and focused?
- [ ] Does it depend on abstractions rather than concrete implementations?
- [ ] Can other developers extend it without modifying the core logic?
- [ ] Is it easy to test in isolation?

---

## Validation Rules

To maintain consistency, consider these guidelines:

1. **Every folder must have an index file** that serves as the public API
2. **Never import from internal files directly** - always use the index
3. **Keep related files together** - tests, types, and styles should be co-located
4. **Use path aliases** instead of relative paths for cross-module imports
5. **Export types explicitly** using `export type { ... }`
6. **Follow naming conventions** consistently across the codebase

---

## Quick Reference

| What you're adding | Where to put it | File naming |
|-------------------|-----------------|-------------|
| Reusable UI component | `frontend/src/components/ui/componentName/` | `ComponentName.tsx` |
| Feature component | `frontend/src/components/feature/componentName/` | `ComponentName.tsx` |
| Custom hook | `frontend/src/hooks/hookName/` | `useHookName.ts` |
| Frontend utility | `frontend/src/lib/utilityName/` | `utilityName.ts` |
| Shared type | `shared/src/types/` | `domain.ts` |
| Shared schema | `shared/src/schemas/` | `domain.ts` |
| Shared utility | `shared/src/utils/utilityName/` | `utilityName.ts` |
| Backend service | `backend/src/services/serviceName/` | `serviceNameService.ts` |
| Backend controller | `backend/src/controllers/` | `domainController.ts` |
| API route | `backend/src/routes/` | `domain.ts` |

---

## Need Help?

If you're unsure where to place a file or how to structure a new module, refer to existing similar modules in the codebase. The patterns shown in this guide are based on the established conventions in this project.
