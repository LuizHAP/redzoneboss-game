# Pitfalls Research

**Domain:** TypeScript/React codebase refactoring (monolithic component splitting)
**Researched:** 2026-02-02
**Confidence:** HIGH

## Critical Pitfalls

Mistakes that cause rewrites, major issues, or transform refactoring into disasters.

### Pitfall 1: Big Bang Context Splitting Without Performance Testing

**What goes wrong:**
Splitting a monolithic context (like `gamePlay.tsx` at 3,074 lines) into multiple smaller contexts without measuring performance impact. All consumers re-render when any context value changes, creating cascading performance problems that are worse than the original monolithic context.

**Why it happens:**
Developers follow the "split by domain" pattern but forget about React Context's re-render behavior. They create separate contexts for user, game state, stats, UI, etc., but don't account for how often each piece of data updates.

**Consequences:**

- App becomes sluggish due to unnecessary re-renders
- Performance regression that's hard to debug
- Users notice lag during game simulation (high-frequency updates)
- Undoing the split is as difficult as the original refactor

**Prevention:**

1. **Profile before splitting** - Use React DevTools Profiler to identify actual performance bottlenecks
2. **Split by update frequency, not just domain** - Separate rarely-changing data (user settings) from frequently-changing data (game state, stats)
3. **Memoize context values** with `useMemo` to prevent unnecessary re-renders
4. **Consider separate state/dispatch contexts** for reducer patterns - components that only dispatch actions shouldn't re-render when state changes
5. **Test performance after each split** - Measure, don't guess

**Warning signs:**

- Components re-render when unrelated context values change
- Game simulation becomes choppy or slow
- React DevTools Profiler shows many unnecessary re-renders
- Console shows "rendered X times" warnings from debug components

**Phase to address:**
Phase 1 (Monolithic component splitting) - MUST validate performance as part of the phase completion criteria

**Sources:**

- [How to Handle React Context Performance Issues (2026-01-24)](https://oneuptime.com/blog/post/2026-01-24-react-context-performance-issues/view) - HIGH confidence (authoritative, current)

### Pitfall 2: Tight Coupling Through Implicit Dependencies

**What goes wrong:**
When splitting large components/services, new modules end up with hidden dependencies on each other. Module A imports from Module B's internal files, which imports from Module A's internal files, creating circular dependencies and unexpected breaks from innocent changes.

**Why it happens:**
Developers split functionality mechanically without establishing clear boundaries. They don't enforce architectural rules through ESLint or monorepo structure, so it's easy to import from anywhere.

**Consequences:**

- Changing a simple prop in a component breaks 50% of the product
- Impossible to understand the dependency tree
- Refactoring becomes a game of whack-a-mole
- Analysis paralysis when trying to make changes

**Prevention:**

1. **Enforce boundaries with ESLint** - Use `import/no-restricted-paths` or `eslint-plugin-boundaries` to prevent importing internal modules
2. **Establish clear layers** - UI → Services → Data Access, never upward
3. **Use barrel exports (sparingly)** - Control public API of each module
4. **Dependency rule** - Higher layers can depend on lower layers, but never the reverse
5. **Audit imports regularly** - Use tools like `madge` to detect circular dependencies

**Warning signs:**

- Import paths look like `../../../components/FeatureA/internal/utils`
- Changing one file breaks tests in seemingly unrelated files
- Circular dependency warnings in bundler or TypeScript
- Fear of making simple changes

**Phase to address:**
Phase 1 (Monolithic component splitting) - MUST establish boundaries before splitting, Phase 2-3 (continuing enforcement)

**Sources:**

- [Some things I learnt from working on big frontend codebases](https://dev.to/noriste/some-things-i-learnt-from-working-on-big-frontend-codebases-1e0a) - HIGH confidence (real-world experience from 250K-1M LOC codebases)
- [React project structure for scale: decomposition, layers and hierarchy](https://dev.to/noriste/some-things-i-learnt-from-working-on-big-frontend-codebases-1e0a) - Referenced in source above

### Pitfall 3: The "You Can't Stop the Business" Trap

**What goes wrong:**
Attempting a major refactor while the old system continues evolving. Business requirements keep changing during the rewrite, the team must maintain two systems simultaneously, and the old system accumulates new features that the new system doesn't have.

**Why it happens:**
Teams don't get a "refactoring pause" from product requirements. Stakeholders continue requesting features, and developers try to build them in both the old (production) and new (refactored) systems.

**Consequences:**

- Refactor takes 3x longer than estimated
- Team burnout from maintaining dual systems
- New system never catches up to old system's feature set
- Project is abandoned halfway through (very common in rewrites)

**Prevention:**

1. **Incremental refactoring** - Never maintain two systems. Refactor piece by piece while keeping the app functional
2. **Strangler fig pattern** - Gradually replace old code with new code, routing traffic incrementally
3. **Feature flag new implementations** - Deploy behind flags, verify, then migrate
4. **Communicate tradeoffs** - Be transparent: "Refactoring this now will speed up future feature development by X%"
5. **Timebox refactor phases** - Each phase must deliver value, not be "done when done"

**For Endzone specifically:**

- Game must remain playable throughout (user constraint)
- Don't create `gamePlay.tsx` v2 while keeping v1 running
- Split context incrementally: extract one concern, verify, commit, repeat
- Use feature flags for new simulation logic

**Warning signs:**

- Long-lived feature branches (more than 1-2 weeks)
- "We'll catch up on features after the refactor"
- Stakeholders asking why everything takes so long
- Morale dropping because "we're not shipping anything"

**Phase to address:**
All phases - Each phase MUST keep the game playable and deliver incremental improvements

**Sources:**

- [You can't stop the business, or why rewrites fail](https://swizec.com/blog/you-can-t-stop-the-business-or-why-rewrites-fail/) - MEDIUM confidence (WebSearch, common pattern)
- [Successful refactoring projects - Prepare to stop at any time](https://matthiasnoback.nl/2021/02/refactoring-prepare-to-stop/) - MEDIUM confidence (WebSearch)

### Pitfall 4: Refactoring Without Test Coverage on Fragile Logic

**What goes wrong:**
The simulation engine has recurring scoring bugs (evidence: 3+ recent commits fixing "scoring low"). Refactoring without comprehensive test coverage means the same bugs will reappear, or new bugs will be introduced in logic that's already fragile.

**Why it happens:**

- Pressure to refactor quickly overrides "write tests first"
- Simulation logic is complex, making it hard to test
- Developers assume refactoring "doesn't change behavior"
- Existing tests may be superficial (happy path only)

**Consequences:**

- Scoring bugs reappear after refactor
- User frustration: "It was broken, now it's broken in a different way"
- Loss of trust in the codebase
- More time fixing bugs than the refactor saved

**Prevention:**

1. **Test BEFORE refactoring** - Characterization tests: capture current behavior, even if it's buggy
2. **Test the tricky parts** - Scoring calculations, OVR calculations, play outcome generation
3. **Property-based testing** - Use fast-check for simulation logic (invariants: scores should be non-negative, OVR should be 1-100, etc.)
4. **Snapshot tests for game states** - Catch unexpected state shape changes
5. **Integration tests for full games** - Simulate a full game, verify expected outcomes

**For Endzone specifically:**

- Scoring system MUST have comprehensive tests before any refactoring
- Recurring bug area = high priority for test coverage
- Document the scoring algorithm in tests (serves as living documentation)

**Warning signs:**

- Scoring bugs reappear after refactor commits
- Tests only check "doesn't crash" not "calculates correctly"
- Fear of changing simulation code
- "We'll add tests later" (never happens)

**Phase to address:**
Phase 0 (if exists) or Phase 1 - MUST add tests for fragile logic before refactoring it

**Sources:**

- [What I Learned After Refactoring 5 Years of Bad Code](https://python.plainenglish.io/what-i-learned-after-refactoring-5-years-of-bad-code-241378268e97) - MEDIUM confidence (WebSearch)
- Industry best practices (HIGH confidence based on common patterns)

### Pitfall 5: Losing Type Safety During Refactor

**What goes wrong:**
The codebase already has 10+ instances of `any` types. Refactoring pressure leads to more `any` usage, type assertions (`as`), and `@ts-ignore` directives. This erodes TypeScript's protection and makes the refactor itself error-prone.

**Why it happens:**

- "Just want to get it working" mentality under time pressure
- Complex types are hard to get right during refactoring
- Developers use `any` to silence TypeScript errors and move on
- Fatigue from fighting type errors during large refactors

**Consequences:**

- Runtime errors that TypeScript should have caught
- Refactoring becomes dangerous (can't trust IDE rename/refactor tools)
- Increased cognitive load (what IS this type really?)
- Technical debt that's harder to fix later

**Prevention:**

1. **Use `unknown` instead of `any`** - Forces runtime validation
2. **Prefer `@ts-expect-error` over `@ts-ignore`** - With explanation of expected error
3. **Validate external data** - Use Zod for server responses, local storage, etc.
4. **No type assertions in tests** - Type test data correctly
5. **Enable strict TypeScript flags** - `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`
6. **Measure type safety** - Track `any` count, aim for zero

**For Endzone specifically:**

- Current codebase has 10+ `any` types (CONCERNS.md)
- Goal: Reduce to zero, not increase during refactor
- Shared package types must be strict (affects both frontend and backend)

**Warning signs:**

- Increasing `any` count during refactor
- `@ts-ignore` without explanations
- Type fatigue: "just add any and move on"
- Runtime errors in development

**Phase to address:**
All phases - Each phase should NOT increase `any` count, ideally decrease it

**Sources:**

- [Some things I learnt from working on big frontend codebases](https://dev.to/noriste/some-things-i-learnt-from-working-on-big-frontend-codebases-1e0a) - HIGH confidence (real-world experience)
- [TypeScript for React Developers: 12 Common Mistakes](https://www.greatfrontend.com/blog/typescript-for-react-developers) - MEDIUM confidence (WebSearch verified with official docs patterns)

### Pitfall 6: Spreading Implementation Details Throughout the Codebase

**What goes wrong:**
When refactoring, external dependencies and implementation details get spread throughout the codebase instead of being hidden behind controlled APIs. Example: Using `dateFns.addDays()` everywhere instead of a single `addOneDayToDate()` utility.

**Why it happens:**

- Convenience: "just use the library directly"
- Not thinking about future replaceability
- Copy-pasting patterns from existing code
- Lack of architectural oversight

**Consequences:**

- Impossible to replace dependencies (breaking changes, security issues)
- 50+ files to update when library changes
- Inconsistent usage patterns
- Refactoring becomes a search-and-replace nightmare

**Prevention:**

1. **Wrap external dependencies** - Create utility functions that use the library
2. **Centralize library usage** - Single module per dependency
3. **Export React-only APIs** - Hide stores/state management implementation
4. **Document library choices** - Why this library? What are we using it for?
5. **Audit imports regularly** - Detect spreading patterns early

**For Endzone specifically:**

- Simulation engine uses randomization - wrap in `RandomGenerator` (already exists, good!)
- Date utilities for season progression - centralize before adding
- State management (Context vs. Zustand?) - hide behind hooks so it's swappable

**Warning signs:**

- Same library imported in 20+ files
- Search for `import { library }` returns hundreds of results
- "We can't update this library because it's everywhere"

**Phase to address:**
All phases - Make this a refactoring principle: hide dependencies behind controlled APIs

**Sources:**

- [Some things I learnt from working on big frontend codebases](https://dev.to/noriste/some-things-i-learnt-from-working-on-big-frontend-codebases-1e0a) - HIGH confidence (real-world experience)

## Moderate Pitfalls

Mistakes that cause delays, frustration, or technical debt but are recoverable.

### Pitfall 7: Dead Code Cascade

**What goes wrong:**
When splitting a large component, you remove imports from the old file. But that module was the last consumer of another module, which becomes dead code. That module had dependencies, and so on. You leave dead code everywhere, confusing future developers.

**Why it happens:**

- Focus on the immediate refactor, not downstream effects
- No tooling to detect unused code automatically
- Fear of breaking something by "too much" deletion

**Consequences:**

- Codebase cluttered with unused files
- New developers waste time reading dead code
- Unclear what's actually used
- Large dependency tree (dead code still included in bundle?)

**Prevention:**

1. **Use `ts-prune` or similar** - Automatically detect unused exports
2. **Delete immediately** - When refactoring removes the last consumer, delete the module
3. **Search for imports** - Before deleting, verify nothing else uses it
4. **Commit deletions separately** - Easier to revert if needed
5. **Regular dead code audits** - Make it part of each phase completion

**Warning signs:**

- Files with 0 imports (IDE shows "file is not used")
- Large files that never seem to execute
- "I think this is old code but I'm not sure"

**Phase to address:**
All phases - Each phase should remove dead code as part of completion criteria

**Sources:**

- [Some things I learnt from working on big frontend codebases](https://dev.to/noriste/some-things-i-learnt-from-working-on-big-frontend-codebases-1e0a) - HIGH confidence (real-world experience)

### Pitfall 8: Generic Types Instead of Discriminated Unions

**What goes wrong:**
Using generic `string`, optional properties (`?`), and loose types when the actual possible values are known and finite. Example: `status: string` instead of `status: 'pending' | 'active' | 'complete'`.

**Why it happens:**

- Faster to write
- Less thinking about domain modeling
- Copying patterns from existing code
- TypeScript fatigue

**Consequences:**

- Code manages generic strings when it should manage finite cases (10x harder)
- Refactoring requires understanding all runtime values
- Missed edge cases (what if `status` is something unexpected?)
- Loss of type safety and autocomplete

**Prevention:**

1. **Model the domain** - Use discriminated unions for state machines
2. **Ban generic strings** - Use string literals or enums for known values
3. **Make invalid states unrepresentable** - TypeScript's strength
4. **Code review focus** - Catch this during PR review

**For Endzone specifically:**

- Game state: `pregame | playing | halftime | final` (not `string`)
- Play types: Use unions, not `string`
- Down/distance: Model valid states (e.g., 4th & 40 doesn't exist)

**Warning signs:**

- Type is `string` or `Record<string, any>` but domain has finite values
- Code has `if (status === 'thing')` checks all over
- Switch statements have `default` that "should never happen"

**Phase to address:**
All phases - Make this a code quality standard for new and refactored code

**Sources:**

- [Some things I learnt from working on big frontend codebases](https://dev.to/noriste/some-things-i-learnt-from-working-on-big-frontend-codebases-1e0a) - HIGH confidence (real-world experience)

### Pitfall 9: Not Tracking Architectural Decisions

**What goes wrong:**
Architectural decisions are made during refactoring (e.g., "we're splitting contexts by update frequency" or "we're using feature flags for incremental rollout"). These aren't documented anywhere. Future developers encounter partially applied approaches and don't understand why.

**Why it happens:**

- Focus on coding, not documentation
- Assumptions that "everyone knows this"
- No established pattern for tracking decisions
- Developers leave, taking context with them

**Consequences:**

- Partially applied refactors (some modules follow pattern, some don't)
- "Why was this done this way?" questions with no answers
- Inconsistent architecture across codebase
- Revisiting old decisions because rationale is lost

**Prevention:**

1. **Use ADRs (Architecture Decision Records)** - Document key decisions with context and rationale
2. **Keep ADRs in version control** - `.planning/adr/` directory
3. **Template for ADRs** - Context, Decision, Consequences, Alternatives considered
4. **Review ADRs in PRs** - Mention which ADR justifies the changes
5. **Mark ADRs as superseded** - When decisions change, don't delete, add new ADR

**For Endzone specifically:**

- Why split gamePlay.tsx into 4 contexts? (Document the reasoning)
- Why use feature flags for simulation logic?
- Why THIS pattern for state management?

**Warning signs:**

- "I think we did it this way because..."
- Inconsistent patterns across similar modules
- New developers asking "why is this like this?" frequently

**Phase to address:**
Phase 1 (establish the practice) - Create ADR for major refactoring approach

**Sources:**

- [Some things I learnt from working on big frontend codebases](https://dev.to/noriste/some-things-i-learnt-from-working-on-big-frontend-codebases-1e0a) - HIGH confidence (real-world experience)

### Pitfall 10: Refactoring Without Local Verification Capability

**What goes wrong:**
Developers make refactoring changes but can't easily verify them locally because:

- Complex setup (frontend + backend + database)
- No seed data for edge cases
- E2E tests are the only verification (slow)
- "It works on my machine" becomes genuine uncertainty

**Why it happens:**

- Focus on making changes, not verification workflow
- Seed data doesn't cover refactor scenarios
- Tests are insufficient or missing
- Time pressure to "just get it done"

**Consequences:**

- Bugs caught in CI (slow feedback loop)
- Fear of pushing changes
- Reduced iteration speed
- "It probably works" mentality

**Prevention:**

1. **Comprehensive seed data** - Include edge cases in db seed
2. **Fast unit tests** - Can run all tests in < 30 seconds
3. **Local API testing** - Easy way to test backend endpoints
4. **Storybook or component playground** - Test UI components in isolation
5. **Verification scripts** - `npm run verify:scoring` to test specific features

**For Endzone specifically:**

- Seed data should include teams with edge cases (empty roster, max OVR, etc.)
- Script to simulate a full game locally and verify scoring
- Easy way to test UI with different game states

**Warning signs:**

- "I'll just push and see if CI passes"
- Long lag between making change and knowing if it works
- Reliance on manual testing in the running app

**Phase to address:**
Phase 1 (improving verification workflow) - This should be an enabler for all other phases

**Sources:**

- Industry best practices - HIGH confidence (common pattern in successful refactor projects)

## Minor Pitfalls

Annoying mistakes that are fixable but waste time.

### Pitfall 11: Console Log Noise Hiding Real Issues

**What goes wrong:**
The codebase has 431 instances of `console.log` (from CONCERNS.md). During refactoring, more logs get added. Real issues get lost in the noise, developers tune out all logs, and production debugging is harder.

**Why it happens:**

- Quick debugging: "just add a console.log"
- Copying patterns from existing code
- No structured logging in place
- "I'll remove it later" (never happens)

**Consequences:**

- Can't find real errors in browser console
- Production logs may leak sensitive info
- Performance overhead (even in production)
- Poor developer experience

**Prevention:**

1. **Use a logging library** - Winston, Pino, or even a simple wrapper
2. **Log levels** - debug, info, warn, error
3. **Remove dev logs in production** - Build step or env check
4. **No `console.log` in PRs** - Enforce via lint rule
5. **Structured logging** - Objects, not strings

**For Endzone specifically:**

- 431 console.logs currently - audit and remove
- Use debug logs for simulation details
- Error logging for scoring anomalies

**Warning signs:**

- Browser console is a wall of text
- "Just ignore the console"
- Finding the actual error takes scrolling

**Phase to address:**
Any phase - Make this a code quality standard

**Sources:**

- [CONCERNS.md](/Users/luizpansarini/Documents/Projetos/touchdown-foot/endzone-simulator/.planning/codebase/CONCERNS.md) - HIGH confidence (directly observed)

### Pitfall 12: Big Pull Requests That Block Review

**What goes wrong:**
Refactoring results in massive PRs (100+ files, 2000+ lines changed). Reviewers can't review effectively, feedback is delayed, and bugs slip through.

**Why it happens:**

- Refactoring touches many files
- Desire to "complete the feature" before requesting review
- Break apart work feels like more effort
- No established pattern for incremental refactoring

**Consequences:**

- Shallow reviews (LGTM without deep inspection)
- Long review cycles (2+ weeks)
- Bugs caught late (in production)
- Reviewer fatigue

**Prevention:**

1. **Incremental refactoring** - Each PR is < 500 lines
2. **Feature flags** - Deploy incomplete work behind flags
3. **Abstract first, implement later** - Create the structure, then fill it in
4. **Require review before continuing** - Don't stack PRs
5. **Descriptive PR descriptions** - Explain what changed and why

**For Endzone specifically:**

- Splitting gamePlay.tsx: Do one context at a time, not all four
- Each PR: Extract context, add tests, verify, repeat
- PR template: "What changed", "How to verify", "Breaking changes"

**Warning signs:**

- PRs take > 1 week to review
- "I'll just review the diff stats"
- PR descriptions are empty or vague

**Phase to address:**
All phases - Make small, reviewable PRs a standard

**Sources:**

- [Some things I learnt from working on big frontend codebases](https://dev.to/noriste/some-things-i-learnt-from-working-on-big-frontend-codebases-1e0a) - HIGH confidence (real-world experience)

## Technical Debt Patterns

Shortcuts that seem reasonable during refactoring but create long-term problems.

| Shortcut                          | Immediate Benefit                      | Long-term Cost                     | When Acceptable                        |
| --------------------------------- | -------------------------------------- | ---------------------------------- | -------------------------------------- |
| "Just add `any` for now"          | Unblocks progress, silences TypeScript | Runtime errors, refactoring danger | **Never** - Use `unknown` instead      |
| "We'll add tests later"           | Faster initial progress                | Bugs, fear of changing, regression | **Never** - Tests first or tests with  |
| "Copy-paste this pattern"         | Quick, familiar                        | Inconsistency, hard to change      | Small scale, if you'll unify later     |
| "Inline this logic temporarily"   | Faster to implement                    | Logic gets copy-pasted everywhere  | If you'll extract within 1-2 days      |
| "Comment out this edge case"      | Unblocks progress                      | Stale code, unclear intent         | **Never** - Delete or TODO with ticket |
| "Ignore this lint rule"           | Moves forward                          | Technical debt accumulates         | If you'll fix within 1 week            |
| "Use global state for simplicity" | Quick, no prop drilling                | Tight coupling, hard to test       | Only for truly global things (theme)   |

## Integration Gotchas

Common mistakes when connecting refactored modules.

| Integration        | Common Mistake                                               | Correct Approach                                       |
| ------------------ | ------------------------------------------------------------ | ------------------------------------------------------ |
| Context splitting  | All consumers re-render when any value changes               | Split by update frequency, memoize values              |
| Frontend ↔ Backend | Frontend implements backend logic (e.g., complex queries)    | Backend API provides needed data, frontend displays it |
| Shared package     | Types drift apart (frontend says one thing, backend another) | Shared types in `@endzone/shared`, validated by Zod    |
| Database access    | Controllers query database directly                          | Repository pattern abstracts database access           |
| Simulation service | Logic scattered across multiple services                     | Single SimulationService with clear interface          |

## Performance Traps

Patterns that work at small scale but fail as the simulation grows.

| Trap                          | Symptoms                           | Prevention                               | When It Breaks                  |
| ----------------------------- | ---------------------------------- | ---------------------------------------- | ------------------------------- |
| Context on every state change | UI lag during game simulation      | Split by update frequency, use selectors | > 10 context consumers          |
| Re-calculating derived stats  | Slow rendering of roster/standings | Memoize expensive calculations           | > 100 players/teams             |
| Unnecessary re-renders        | Choppy animation, high CPU         | React.memo, useMemo, useCallback         | > 50 components consuming state |
| Large bundle size             | Slow app startup                   | Code splitting, lazy loading             | > 2MB JavaScript                |
| Database queries in render    | Network waterfalls, slow UI        | Query in useEffect/loading state         | > 10 concurrent queries         |

For Endzone specifically:

- Game simulation runs frequently (every play) - MUST be fast
- Roster view shows 50+ players - Re-calc OVR carefully
- Season progression touches all teams - Batch operations

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Context split:**
  - Missing: Performance testing with React DevTools Profiler
  - Verify: Run profiler, check for unnecessary re-renders
  - Missing: Memoization of context values
  - Verify: Check for `useMemo` on context value objects

- [ ] **Service extraction:**
  - Missing: Error handling and logging
  - Verify: Call service with bad data, check error messages
  - Missing: Input validation (Zod schemas)
  - Verify: Pass invalid data, ensure it's rejected

- [ ] **Component split:**
  - Missing: Tests for new components
  - Verify: Check test file exists and covers key scenarios
  - Missing: PropTypes or TypeScript export
  - Verify: Component can be imported without errors

- [ ] **Simulation refactor:**
  - Missing: Regression tests for scoring
  - Verify: Simulate 100 games, check scores are reasonable
  - Missing: Property-based tests for invariants
  - Verify: fast-check tests for OVR 1-100, scores >= 0

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall                                          | Recovery Cost | Recovery Steps                                                                                                               |
| ------------------------------------------------ | ------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Big bang context split causes performance issues | HIGH          | 1. Roll back to monolithic context 2. Split incrementally with profiling 3. Test each split with profiler                    |
| Circular dependencies introduced                 | MEDIUM        | 1. Graph dependencies with `madge` 2. Identify cycles 3. Introduce interface layer to break cycles                           |
| Scoring bugs reappeared                          | HIGH          | 1. Add comprehensive tests NOW 2. Git bisect to find breaking change 3. Fix with test coverage 4. Document scoring algorithm |
| `any` types proliferated                         | MEDIUM        | 1. Search for all `any` usage 2. Replace with `unknown` + validation 3. Enable strict TS flags to prevent new ones           |
| Dead code everywhere                             | LOW           | 1. Run `ts-prune` to find unused exports 2. Verify each is truly unused 3. Delete in focused cleanup PRs                     |
| Performance regression                           | HIGH          | 1. Profile to find bottleneck 2. Add metrics/logs 3. Optimize hot path 4. Add performance test                               |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall                                      | Prevention Phase                                               | Verification                                            |
| -------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------- |
| Big bang context split without testing       | Phase 1 - Performance profiling MUST be part of split criteria | React DevTools Profiler shows no unnecessary re-renders |
| Tight coupling through implicit dependencies | Phase 1 - Establish ESLint boundaries before splitting         | `import/no-restricted-paths` passes, no circular deps   |
| "Can't stop the business" trap               | All phases - Incremental refactoring, feature flags            | Game remains playable, each commit improves something   |
| Refactoring fragile logic without tests      | Phase 0/1 - Add tests before touching simulation               | All scoring tests pass, no regressions                  |
| Losing type safety during refactor           | All phases - Track `any` count, use `unknown`                  | `any` count decreased or same, not increased            |
| Spreading implementation details             | All phases - Wrap dependencies in utilities                    | Each external lib used in < 5 files                     |
| Dead code cascade                            | All phases - Delete unused modules immediately                 | `ts-prune` finds 0 unused exports                       |
| Generic types instead of unions              | All phases - Code review standard                              | PRs rejected for `string` when union is appropriate     |
| Not tracking architectural decisions         | Phase 1 - Create ADR for refactoring approach                  | Each major decision has ADR in `.planning/adr/`         |
| No local verification                        | Phase 1 - Improve seed data and test speed                     | Can run full test suite locally in < 30s                |
| Console log noise                            | Any phase - Lint rule against `console.log`                    | 0 new `console.log` in production code                  |
| Big PRs blocking review                      | All phases - PR size limit (< 500 lines)                       | All PRs reviewable in < 30 minutes                      |

## Sources

- [How to Handle React Context Performance Issues](https://oneuptime.com/blog/post/2026-01-24-react-context-performance-issues/view) - HIGH confidence (current, authoritative, 2026)
- [Some things I learnt from working on big frontend codebases](https://dev.to/noriste/some-things-i-learnt-from-working-on-big-frontend-codebases-1e0a) - HIGH confidence (real-world experience from 250K-1M LOC codebases)
- [TypeScript for React Developers: 12 Common Mistakes](https://www.greatfrontend.com/blog/typescript-for-react-developers) - MEDIUM confidence (verified patterns)
- [You can't stop the business, or why rewrites fail](https://swizec.com/blog/you-can-t-stop-the-business-or-why-rewrites-fail/) - MEDIUM confidence (WebSearch, common pattern)
- [Successful refactoring projects - Prepare to stop at any time](https://matthiasnoback.nl/2021/02/refactoring-prepare-to-stop/) - MEDIUM confidence (WebSearch)
- [Why I Learnt From Refactoring 5 Years of Bad Code](https://python.plainenglish.io/what-i-learned-after-refactoring-5-years-of-bad-code-241378268e97) - MEDIUM confidence (WebSearch)
- [CONCERNS.md](/Users/luizpansarini/Documents/Projetos/touchdown-foot/endzone-simulator/.planning/codebase/CONCERNS.md) - HIGH confidence (directly observed in codebase)
- Industry best practices for refactoring - HIGH confidence (common patterns across multiple sources)

---

_Pitfalls research for: TypeScript/React monolithic codebase refactoring_
_Researched: 2026-02-02_
