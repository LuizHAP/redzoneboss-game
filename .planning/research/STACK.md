# Technology Stack

**Project:** Endzone Simulator Refactor
**Domain:** Brownfield TypeScript/React codebase refactoring
**Researched:** 2026-02-02
**Confidence:** HIGH

## Recommended Stack

### Core Technologies (Keep - Already Compatible)

| Technology      | Version | Purpose      | Why Recommended                                         |
| --------------- | ------- | ------------ | ------------------------------------------------------- |
| React           | 18.3.1  | UI framework | Stable, mature, perfect for component-based refactoring |
| Vite            | 6.0.5   | Build tool   | Fast HMR, native ESM, excellent for large codebases     |
| TypeScript      | 5.3.3   | Type safety  | Essential for safe refactoring at scale                 |
| TanStack Router | 1.93.1  | Routing      | File-based routing, type-safe navigation                |
| Express.js      | 4.18.2  | Backend API  | Stable, well-supported, fits simulation engine          |
| Drizzle ORM     | 0.36.4  | Database     | Type-safe queries, excellent SQLite support             |
| Zod             | 3.23.8  | Validation   | Runtime type safety, schema-first approach              |

**Rationale:** The existing stack is modern and well-suited for refactoring. No major framework changes needed.

### Refactoring & Code Analysis Tools

| Tool                   | Version | Purpose                        | Why Helps with REFACTORING                                                                                    |
| ---------------------- | ------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| **ts-morph**           | Latest  | AST-based transformations      | Wrapper around TypeScript Compiler API; successfully refactored 150k LOC in 2025; type-safe code manipulation |
| **jscodeshift**        | Latest  | Codemod runner                 | Facebook's toolkit for large-scale automated refactoring; community-driven transformations                    |
| **react-codemod**      | Latest  | React-specific transformations | Essential for React API migrations; built on jscodeshift                                                      |
| **madge**              | Latest  | Dependency graph visualization | Maps circular dependencies; identifies coupling issues                                                        |
| **dependency-cruiser** | Latest  | Dependency rules enforcement   | Validates dependency rules; prevents architectural violations                                                 |
| **@typescript-eslint** | Latest  | Type-aware linting             | Catches type issues during refactoring; IDE integration                                                       |

**Rationale:** These tools enable **automated, type-safe refactoring** at scale. ts-morph is the standout choice for large brownfield projects (proven at 150k LOC).

### Testing & Quality Assurance

| Tool                       | Version            | Purpose           | When to Use                                        |
| -------------------------- | ------------------ | ----------------- | -------------------------------------------------- |
| **Vitest**                 | 2.1.0 (installed)  | Unit testing      | Already installed; faster than Jest, Vite-native   |
| **@testing-library/react** | 16.1.0 (installed) | Component testing | Already installed; behavior-focused testing        |
| **@vitest/coverage-v8**    | 2.1.0 (installed)  | Coverage reports  | Already installed; `vitest run --coverage`         |
| **MSW**                    | 2.6.0 (installed)  | API mocking       | Already installed; mock backend during refactoring |
| **Playwright**             | 1.57.0 (installed) | E2E testing       | Already installed; catch regressions after splits  |

**Rationale:** Current test stack is **2025-standard**. Vitest + React Testing Library is the modern replacement for Jest. Focus on **increasing coverage** before major refactors.

### Code Quality & Linting

| Tool                     | Version            | Purpose            | Configuration Tips                                        |
| ------------------------ | ------------------ | ------------------ | --------------------------------------------------------- |
| **ESLint**               | 8.56.0 (installed) | Linting            | Upgrade to ESLint 9 (flat config) for better performance  |
| **@typescript-eslint**   | Latest             | TypeScript rules   | Enable `strict-type-checked` rules for refactoring safety |
| **eslint-plugin-import** | Latest             | Import/order rules | Enforce direct imports (no barrel re-exports)             |
| **Prettier**             | 3.8.1 (installed)  | Formatting         | Already installed; configure to match STYLE_GUIDE.md      |

**Rationale:** Flat config (ESLint 9) is the **2025 standard**. Type-aware linting catches bugs during refactoring that traditional linters miss.

### Type Safety Enforcement

| Tool                                              | Purpose                   | Configuration                              |
| ------------------------------------------------- | ------------------------- | ------------------------------------------ |
| **TypeScript strict mode**                        | Eliminate `any` types     | Enable all strict flags in tsconfig        |
| **@typescript-eslint/no-any**                     | Lint rule against `any`   | Catch unsafe types during refactor         |
| **@typescript-eslint/strict-boolean-expressions** | Prevent truthy/falsy bugs | Enforce explicit boolean checks            |
| **zod**                                           | Runtime validation        | Already installed; validate API boundaries |

**Rationale:** The project's major issue is type safety (`any` types, console logging). These tools **gradually enforce strict typing** without requiring complete rewrites.

### Development Tools

| Tool                    | Purpose                      | Notes                                            |
| ----------------------- | ---------------------------- | ------------------------------------------------ |
| **tsx**                 | Backend TypeScript execution | Already installed (v4.7.0); use for backend dev  |
| **concurrently**        | Run multiple services        | Already installed; dev script already configured |
| **cross-env**           | Cross-platform env vars      | Already installed; Electron builds               |
| **husky + lint-staged** | Pre-commit hooks             | Already installed; enforce STYLE_GUIDE.md rules  |

**Rationale:** Dev tooling is solid. Focus on **extending hooks** to check file sizes and prevent barrel exports.

## Installation

### New Refactoring Tools

```bash
# Core refactoring tools
npm install -D ts-morph jscodeshift
npm install -D react-codemod

# Dependency analysis
npm install -D madge dependency-cruiser

# ESLint upgrades (flat config)
npm install -D eslint@9 @typescript-eslint/utils @typescript-eslint/parser @typescript-eslint/eslint-plugin
```

### Configuration Files

Create these for refactoring tooling:

**`dependency-cruiser.config.cjs`**

```javascript
module.exports = {
  forbidden: [
    {
      name: 'no-barrel-re-exports',
      from: { path: 'src' },
      to: { path: 'src/index.ts' },
    },
    {
      name: 'no-circular-deps',
      circular: true,
    },
  ],
};
```

**`eslint.config.js`** (Flat config - ESLint 9)

```javascript
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';

export default [
  {
    files: ['**/*.ts', '**/*.tsx'],
    plugins: { '@typescript-eslint': tseslint },
    languageOptions: { parser: tsparser },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/strict-boolean-expressions': 'warn',
    },
  },
];
```

## Alternatives Considered

| Recommended        | Alternative          | Why Not                                         |
| ------------------ | -------------------- | ----------------------------------------------- |
| ts-morph           | **Moderne platform** | Enterprise pricing; overkill for single project |
| ts-morph           | **OpenRewrite**      | Java-centric; TS support less mature            |
| Vitest             | **Jest**             | Slower; not ESM-native; being phased out        |
| ESLint flat config | **Legacy .eslintrc** | Deprecated in ESLint 9; slower performance      |

**Note:** Moderne is excellent for **enterprise-scale** refactoring (millions of lines) but not cost-effective for this project.

## What NOT to Use

| Avoid                                      | Why                                         | Use Instead                                   |
| ------------------------------------------ | ------------------------------------------- | --------------------------------------------- |
| **Regex-based refactoring**                | Fragile; breaks on syntax variations        | AST-based tools (ts-morph, jscodeshift)       |
| **Barrel exports** (`index.ts` re-exports) | Creates circular deps; hinders tree-shaking | Direct imports from component folders         |
| **`any` type**                             | Defeats TypeScript's purpose                | `unknown` + type narrowing                    |
| **Console logging**                        | No structure; hard to debug                 | Proper error handling + logging library       |
| **Monolithic files** (>200 lines)          | Unmaintainable; hides complexity            | Component extraction following STYLE_GUIDE.md |
| **Rewrite from scratch**                   | Loses domain knowledge; risky               | Incremental refactoring with tests            |
| **Prop drilling**                          | Couples components to context               | Context providers or composition              |
| **Large contexts**                         | Violates ISP; hard to optimize              | Split contexts by concern                     |

## Stack Patterns by Refactoring Phase

**Phase 1 - Analysis & Planning:**

- Use `madge` to generate dependency graphs
- Use `dependency-cruiser` to find circular deps
- Use `wc -l` to identify files over limits (you already know gamePlay.tsx is 3,074 lines)
- Create refactoring roadmap based on coupling

**Phase 2 - Test Safety Net:**

- Write tests for existing behavior (Vitest + React Testing Library)
- Achieve minimum 60% coverage before refactoring
- Use MSW to mock API calls
- Run tests in watch mode during refactoring

**Phase 3 - Incremental Refactoring:**

- Extract sub-components (follow STYLE_GUIDE.md folder structure)
- Use ts-morph for automated type-safe transformations
- Enable strict TypeScript rules incrementally
- Update tests after each extraction

**Phase 4 - Type Safety:**

- Replace `any` with `unknown` + type guards
- Add Zod schemas at API boundaries
- Enable `strict` mode in tsconfig.json
- Use `@typescript-eslint/no-any` rule

**Phase 5 - Validation:**

- Run `dependency-cruiser` to ensure no circular deps
- Check test coverage remains high
- Run E2E tests (Playwright) to verify flows
- Measure bundle size impact

## Version Compatibility

| Package                | Compatible With | Notes                               |
| ---------------------- | --------------- | ----------------------------------- |
| ts-morph               | TypeScript 5.3+ | Wrapper around Compiler API         |
| jscodeshift            | TypeScript 4.0+ | Recompile transforms before running |
| dependency-cruiser     | TypeScript 5.0+ | Supports latest TS features         |
| ESLint 9 (flat config) | TypeScript 5.0+ | Requires parser@8.0+                |
| Vitest 2.1             | Vite 6.0+       | Already satisfied                   |

## Migration Path

### Current State → Target State

**Already Done:**

- ✅ Vitest installed
- ✅ React Testing Library installed
- ✅ MSW installed
- ✅ Playwright installed
- ✅ TypeScript 5.3.3
- ✅ ESLint 8.56.0

**Next Steps (Priority Order):**

1. **Install refactoring tools** - ts-morph, jscodeshift, dependency-cruiser
2. **Generate dependency graph** - Identify circular dependencies
3. **Write tests for monolithic files** - Focus on gamePlay.tsx first
4. **Extract sub-components** - Follow STYLE_GUIDE.md structure
5. **Enable ESLint flat config** - Modernize linting setup
6. **Gradual strict mode** - Replace `any` types incrementally

## Sources

### High Confidence (Official Documentation)

- [ts-morph GitHub](https://github.com/dsherret/ts-morph) - Verified capabilities for AST manipulation
- [Vitest Documentation](https://vitest.dev/) - Confirmed Vite-native testing approach
- [TypeScript Compiler API Docs](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API) - Foundation for ts-morph

### Medium Confidence (2025 Articles - Official Blogs Verified)

- [Modern Linting in 2025: ESLint Flat Config with TypeScript](https://advancedfrontends.com/eslint-flat-config-typescript-javascript/) - Apr 9, 2025
- [React Testing in 2025: Stop Mocking, Start Trusting Your Components](https://dev.to/tahamjp/react-testing-in-2025-stop-mocking-start-trusting-your-components-3h4f) - Oct 31, 2025
- [TypeScript Best Practices in 2025](https://dev.to/mitu_mariam/typescript-best-practices-in-2025-57hb) - Mar 2025
- [ESLint 2025 Year in Review](https://eslint.org/blog/2026/01/eslint-2025-year-review/) - Jan 2026

### Medium Confidence (Case Studies)

- [Refactoring 150k lines of code using ts-morph](https://blog.zwave-js.io/2025/03/06/ts-morph-to-the-rescue/) - Mar 6, 2025 (Z-Wave JS)
- [AST-based refactoring with ts-morph](https://kimmo.blog/posts/8-ast-based-refactoring-with-ts-morph/) - Technical deep dive

### Low Confidence (Community Discussions - Use With Caution)

- [Moderne Adds JavaScript: Automated Refactoring at Scale](https://www.moderne.ai/blog/automated-javascript-refactoring-at-enterprise-scale) - Enterprise solution
- Various Reddit discussions (linked in search results) - Community opinions only

### Architecture & Pattern Sources

- [From Monoliths to Modules: The React Revolution](https://b-benjithomas.medium.com/from-monoliths-to-modules-11c1f2f30771)
- [Breaking Down React Components: From Monolithic to Compound Pattern](https://zane-portfolio.kiyo-n-zane.com/blog/by/developer/from_monolithic_to_react_compound_pattern/)
- [React Component Architecture: Best Practices for Scale](https://rtcamp.com/handbook/react-best-practices/component-architecture/) - Dec 4, 2025
- MDN: [Componentizing our React app](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Frameworks_libraries/React_components) - Jun 24, 2025

---

**Key Takeaway:** The existing stack is solid. Focus on **adding refactoring tools** (ts-morph, dependency-cruiser) and **gradually enforcing strictness** through ESLint and TypeScript configuration. Do **NOT** rewrite from scratch.

_Stack research for: Endzone Simulator Refactor_
_Researched: 2026-02-02_
