# Phase 4: Monolithic Context Splitting - Context

**Gathered:** 2026-07-18
**Status:** Ready for planning

<domain>
## Phase Boundary

Split the monolithic `GamePlayContext` (`packages/frontend/src/lib/gamePlay.tsx`, currently 3,137 lines) into focused contexts by update frequency, and decompose `liveGameBroadcast.tsx` (814 lines) into components under the 200-line STYLE_GUIDE.md limit — without breaking gameplay or regressing render performance.

**Existing artifacts are stale and must be replanned:** 10 plans (04-01 through 04-10) and 04-RESEARCH.md were created 2026-02-06, before the 2026-07-12 camelCase file/folder refactor (commit `f5d346a`). They reference PascalCase paths (`components/game/LiveGameBroadcast.tsx`, `GameHeader/index.tsx`) that no longer exist, and use `index.tsx` file names that now violate the repo's naming standard. The actual file moved to `components/liveGameUi/liveGameBroadcast.tsx`. Treat prior plans/research as historical reference only — regenerate them.

</domain>

<decisions>
## Implementation Decisions

### Migration Strategy

- **D-01:** Atomic cutover — build all 5 split contexts, then replace `gamePlay.tsx` and its single consumer (`liveGameBroadcast.tsx`) in one coordinated change. No parallel/gradual coexistence period. Chosen because blast radius is small: `useGamePlay()` has exactly one consumer in the whole frontend today.

### Component Decomposition Scope

- **D-02:** Build on top of the component extraction that already happened organically since February (outside this phase's original plans): `scoreDisplay.tsx`, `fieldVisualization.tsx`, `weekScoreboard/weekScoreboard.tsx`, `tacticalPrompts.tsx` (exports `GameControls`), and three modal components (`coinTossModal/`, `kickoffModal/`, `pauseModal/`). Do NOT re-architect these into the original plan's `GameHeader/GameBoard/GamePanels/GameControls/GameModals` grouping — that grouping is superseded. Only decompose what's still left inside `liveGameBroadcast.tsx` itself (orchestration logic, remaining inline sections) to get it under 200 lines.

### Performance Validation

- **D-03:** Keep the manual React DevTools Profiler verification step (as in original Plan 04-10) as the final sign-off gate before the phase is considered done. No automated render-count test requirement was added — user explicitly chose the manual-only option over automated or combined approaches.

### Claude's Discretion

- How the 5 contexts are internally bucketed for the newer state fields not present in the original Feb split proposal (`ceremonyPhase`, `coinTossResult`, `kickoffResult`, `backgroundGames`, `currentWeek`, `aiDecisionMaker`, `isSimulatingInstantly`, `pendingTacticalDecision`). Wave 1's baseline profiling (Plan 04-01 equivalent) should empirically determine update frequency per field rather than assigning by guesswork.
- Exact internal shape/naming of the context factory and hook names, as long as they follow STYLE_GUIDE.md (camelCase files/folders, no `index.tsx`, no barrel re-exports).

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase 4 requirements & prior artifacts

- `.planning/REQUIREMENTS.md` §REQ-007 (Component Composition) and §REQ-009 (Context Splitting) — NOTE: acceptance criteria text mentions `index.tsx` sub-components; this is superseded by the current STYLE_GUIDE.md naming standard (no index files). Follow STYLE_GUIDE.md, not the literal REQ-007 wording.
- `.planning/phases/04-monolithic-context-splitting/04-RESEARCH.md` — technical patterns (context factory, memoization, React Context Module Pattern) are still valid; file paths and naming examples are stale (pre-refactor).
- `.planning/phases/04-monolithic-context-splitting/04-01-PLAN.md` through `04-10-PLAN.md` — historical reference only, all need regeneration against current file paths/naming.
- `.planning/phases/04-monolithic-context-splitting/STATUS.md` — same staleness caveat.

### Project-level standards

- `CLAUDE.md` / `docs/STYLE_GUIDE.md` — camelCase files/folders, no `index.ts`/`index.tsx` (except router routes and package entrypoints), no barrel re-exports, 200-line component limit, 150-line service limit.
- `.planning/PROJECT.md` — "Gameplay stability" constraint: game must remain playable throughout refactoring.
- `.planning/codebase/CONCERNS.md` #3 — "Monolithic Context Provider" (original motivating concern for this phase).

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `packages/frontend/src/components/liveGameUi/scoreDisplay.tsx`, `fieldVisualization.tsx`, `weekScoreboard/weekScoreboard.tsx`, `tacticalPrompts.tsx` (exports `GameControls`) — already-extracted components consumed by `liveGameBroadcast.tsx`. Keep as-is per D-02.
- `packages/frontend/src/components/liveGameUi/{coinTossModal,kickoffModal,pauseModal}/` — already-extracted, camelCase-compliant modal components with co-located `types.ts` and sub-components (e.g. `coinTossModal/components/animatedCoin/`).

### Established Patterns

- Sub-components already follow the target convention: `folderName/folderName.tsx` + `folderName/types.ts` + `folderName/components/subName/subName.tsx` + `folderName.test.tsx` co-located. Use this as the pattern for any new components created in this phase, not the stale `index.tsx` pattern from 04-RESEARCH.md.
- `GamePlayContextValue` (in `gamePlay.tsx`) currently extends `GamePlayState` with 13 action functions (`initializeGame`, `handleCoinTossChoices`, `startGame`, `proceedToKickoff`, `proceedToGamePlay`, `pauseGame`, `resumeGame`, `playNextPlay`, `setSimulationSpeed`, `submitDecision`, `resetGame`, `simulateInstantly`, `toggleAiDecisionMaker`) — more than the ~6 originally scoped for `ActionsContext` in 04-RESEARCH.md.

### Integration Points

- Only one consumer of `useGamePlay()` exists in the frontend: `packages/frontend/src/components/liveGameUi/liveGameBroadcast.tsx`. This significantly de-risks the atomic cutover (D-01) — no fan-out across many components to coordinate.
- `GamePlayState` (in `gamePlay.tsx`, lines ~90-141) now has 26 fields, up from the state shape assumed by the Feb research doc — includes ceremony/coin-toss/kickoff/background-game/AI-decision-maker fields added by later feature work (background simulation, AI decision pause fixes, per STATE.md history).

</code_context>

<specifics>
## Specific Ideas

No specific UI/behavior requirements beyond the three decisions above — this is a structural/performance refactor, not a user-facing feature change.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

_Phase: 4-monolithic-context-splitting_
_Context gathered: 2026-07-18_
