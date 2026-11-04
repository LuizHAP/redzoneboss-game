# Validate Tests

Run tests for recently modified files to ensure code quality.

## Usage

Run this skill after making code changes to validate that all tests pass.

## Instructions

1. **Check git status** to see modified files
2. **Find test files** for each modified source file
3. **Run relevant tests** based on what was modified:
   - For site or game changes: `npm run test:website -- <test-file>`
   - For league changes: `yarn workspace @endzone/league run test <test-file>`
   - For shared package changes: `npm run test --workspace=@endzone/shared -- <test-file>`
   - If no specific test found, run the full test suite for that workspace
4. **Report results**:
   - ✅ All tests passing
   - ❌ Tests failing with details

## Test File Conventions

- Frontend components: `ComponentName/index.test.tsx` or `ComponentName/index.test.ts`
- League services: `<name>.test.ts` next to the source file
- Shared utilities: `__tests__/` directory or `*.test.ts` files

## Example

```bash
# After modifying packages/website/game/components/career/careerBar/careerBar.tsx
npm run test:website -- game/components/career/careerBar/careerBar.test.tsx

# After modifying packages/league/src/services/roster/rosterService.ts
yarn workspace @endzone/league run test src/services/roster/rosterService.test.ts
```

## Notes

- Tests should always pass before considering changes complete
- If tests fail, analyze the failure and fix the issue
- Some test files may be new/untracked (check git status for `??` entries)

## Commits

When committing (e.g. via "Get things done" or agent workflows):

- **Never use `git commit --no-verify` or `-n`.** Always let the pre-commit hook run (typecheck, lint, related tests).
- If typecheck, lint, or tests fail: fix the issues and retry the commit; do not bypass with `--no-verify`.
