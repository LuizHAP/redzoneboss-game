# @endzone/shared

Shared utilities, types, constants, and schemas for Endzone Simulator.

## ⚠️ Hot Reload Notice

**When you modify files in this package, they need to be rebuilt for changes to take effect in other packages.**

### Auto-Rebuild (Recommended)

The `dev` script at the root automatically watches this package:

```bash
# From project root - includes shared watch
npm run dev
```

### Manual Rebuild

If you're running backend/frontend separately, rebuild this package after changes:

```bash
# From packages/shared
npm run build

# Or from project root
npm run build:shared
```

### Watch Mode

To only watch this package:

```bash
npm run dev
```

## Why is this needed?

This package is a dependency of `@endzone/backend` and `@endzone/frontend`. TypeScript watches in those packages don't detect changes in shared dependencies, so we need to manually trigger a rebuild when shared code changes.

## Development

```bash
# Build once
npm run build

# Watch mode
npm run dev

# Type check
npm run typecheck

# Run tests
npm test

# Watch tests
npm run test:watch
```
