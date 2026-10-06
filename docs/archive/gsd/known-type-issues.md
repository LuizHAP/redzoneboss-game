# Known TypeScript Issues

**Generated:** 2026-02-02
**Phase:** 01-test-safety-net-foundation
**Plan:** 01-02 (Install Refactoring Tools)

## Summary

After enabling strict TypeScript flags (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), the typecheck revealed **795 TypeScript errors** across the codebase.

These are **existing issues** that were hidden by less strict type checking. They will be fixed in **Phase 5 (Type Safety)**.

## New Strict Flags Enabled

1. **`noUncheckedIndexedAccess`**: Makes accessing array/object indices return `undefined` instead of assuming the value exists
2. **`exactOptionalPropertyTypes`**: Enforces that `undefined` is not a valid value for optional properties

## Error Breakdown by Category

### 1. Indexed Access Issues (~400 errors)
- **Pattern**: `array[index]`, `obj[key]` without null checks
- **Example**: `game.players[id]` → `game.players[id] ?? undefined`
- **Fix Phase**: Phase 5

### 2. Optional Property Issues (~200 errors)
- **Pattern**: Properties that could be `undefined` accessed without null checks
- **Example**: `team.name` when `team` could be undefined
- **Fix Phase**: Phase 5

### 3. Drizzle ORM Query Issues (~100 errors)
- **Pattern**: Database queries where `where` clause receives `string | undefined`
- **Location**: `src/controllers/franchiseController/index.ts`, `src/controllers/gamesController/index.ts`
- **Example**: `eq(teams.id, teamId)` where `teamId` might be undefined
- **Fix Phase**: Phase 5

### 4. Array Method Issues (~50 errors)
- **Pattern**: `array.find()` without null check on result
- **Example**: `const game = games.find(g => g.id === id)` followed by accessing `game.score`
- **Fix Phase**: Phase 5

### 5. Other Type Issues (~45 errors)
- **Pattern**: Various type narrowing and assertion issues
- **Fix Phase**: Phase 5

## Impact

- **Build**: Typecheck now fails (as expected)
- **Runtime**: No impact - these are type-time errors only
- **Development**: IDE shows red squigglies, but code still runs
- **Testing**: Tests still pass - runtime behavior unchanged

## Next Steps

1. **Phase 2-4**: Continue refactoring with these errors documented
2. **Phase 5**: Fix all 795 type errors systematically
3. **Verification**: `npm run typecheck` must pass after Phase 5

## Strategy for Phase 5

1. Fix by file (starting with simulation engine)
2. Add proper null checks and type guards
3. Use non-null assertions only where provably safe
4. Leverage Drizzle's type system for database queries
5. Add tests to prevent regression

## Files with Most Errors

1. `src/controllers/franchiseController/index.ts` - ~20 errors
2. `src/controllers/gamesController/index.ts` - ~15 errors
3. `src/simulation/matchEngine/index.ts` - ~10 errors
4. `src/simulation/playGenerator/index.ts` - ~8 errors
5. (Remaining errors distributed across ~200 files)

---

**Note**: These errors are **expected and documented**. Do NOT fix them during Phases 1-4. They will be addressed systematically in Phase 5.
