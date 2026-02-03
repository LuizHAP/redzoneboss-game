# Git Hooks

This directory contains scripts that run automatically during Git operations to maintain code quality.

## Pre-commit Hook

The pre-commit hook runs automatically before each commit and performs the following checks:

1. **Lint-staged** - Auto-formats staged files with ESLint and Prettier
2. **TypeScript Check** - Ensures no TypeScript errors in the codebase (`npm run typecheck`)
3. **Lint** - Full lint across all workspaces (`npm run lint`)
4. **Relative Imports Check** - Warns about parent folder relative imports (should use `@` alias)
5. **Related Tests** - Runs tests for any changed files

### Bypass Pre-commit Hook

If you need to bypass the pre-commit hook:

```bash
git commit --no-verify -m "your message"
```

## Commit-msg Hook

The commit-msg hook validates commit messages follow the [Conventional Commits](https://www.conventionalcommits.org/) format.

### Format

```
<type>(<scope>): <description>
```

### Valid Types

- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation changes
- `style` - Code style changes (formatting, missing semi-colons, etc.)
- `refactor` - Code refactoring (neither fixes a bug nor adds a feature)
- `perf` - Performance improvements
- `test` - Adding or updating tests
- `build` - Build system changes (npm, webpack, etc.)
- `ci` - CI configuration changes
- `chore` - Other changes (doesn't modify src or test files)
- `revert` - Revert a previous commit

### Examples

✅ Good commit messages:

- `feat: add dark mode toggle`
- `fix: resolve color contrast issue in Button`
- `docs: update git hooks documentation`
- `feat(design-system): add new Card component`
- `refactor(api): simplify error handling`

❌ Bad commit messages:

- `Add new feature` (missing type)
- `Feature: add dark mode` (use 'feat' not 'Feature')
- `feat:add dark mode` (missing space after colon)
- `feat: Add dark mode` (description should be lowercase)

### Bypass Commit-msg Hook

If you need to bypass the commit-msg hook:

```bash
git commit --no-verify -m "your message"
```

## Installation

Hooks are automatically installed when you run `npm install`. If you need to reinstall them manually:

```bash
npm run prepare
```

## Scripts

- `check-commit-msg.js` - Validates commit message format
- `check-relative-imports.js` - Warns about parent folder relative imports
- `run-related-tests.js` - Runs tests for changed files
