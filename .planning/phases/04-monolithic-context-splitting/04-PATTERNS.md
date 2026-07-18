# Phase 4: Monolithic Context Splitting - Pattern Map

**Mapped:** 2026-07-18
**Files analyzed:** 15 (5 new contexts + composing provider + types + 7 modified consumers + liveGameBroadcast.tsx + tests)
**Analogs found:** 13 / 15

**Naming note:** Per 04-CONTEXT.md ("Claude's Discretion"), exact file/hook names below are
illustrative, not mandatory. What IS mandatory: camelCase files/folders, no `index.tsx`, no
barrel re-exports, and — per D-02 — do NOT regroup existing extracted components
(`scoreDisplay.tsx`, `fieldVisualization.tsx`, `weekScoreboard/`, `tacticalPrompts.tsx`,
`coinTossModal/`, `kickoffModal/`, `pauseModal/`) into new `GameHeader`/`GameBoard`/`GamePanels`/
`GameModals` folders.

## File Classification

| New/Modified File                                                                                                       | Role                     | Data Flow                                           | Closest Analog                                                                                                                                                    | Match Quality |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `lib/gamePlay/gameStaticContext.tsx` (new)                                                                              | provider                 | CRUD (load-once, rare updates)                      | `lib/franchise.tsx`                                                                                                                                               | exact         |
| `lib/gamePlay/gameLiveStateContext.tsx` (new)                                                                           | provider                 | streaming (updates every play)                      | `lib/gamePlay.tsx` (state slice)                                                                                                                                  | role-match    |
| `lib/gamePlay/gamePlaysContext.tsx` (new)                                                                               | provider                 | event-driven (append-only log)                      | `lib/gamePlay.tsx` (`plays` slice)                                                                                                                                | role-match    |
| `lib/gamePlay/gameUiStateContext.tsx` (new)                                                                             | provider                 | event-driven (user interaction / phase transitions) | `lib/onboarding.tsx`                                                                                                                                              | role-match    |
| `lib/gamePlay/gameActionsContext.tsx` (new)                                                                             | provider                 | event-driven (stable dispatchers)                   | `lib/auth.tsx` (action functions)                                                                                                                                 | exact         |
| `lib/gamePlay/gamePlayProvider.tsx` (new, composing)                                                                    | provider                 | request-response (composition root)                 | none in codebase (first multi-context composition)                                                                                                                | no analog     |
| `lib/gamePlay/types.ts` (new)                                                                                           | utility (types)          | n/a                                                 | `lib/gamePlay.tsx` lines 39-141 (types already inline)                                                                                                            | exact         |
| `components/liveGameUi/liveGameBroadcast.tsx` (modify, trim to <200 lines)                                              | component (orchestrator) | request-response                                    | itself (pre-refactor version) + `coinTossModal/coinTossModal.tsx` for modal-orchestration style                                                                   | role-match    |
| new orchestration sub-component(s) extracted from `liveGameBroadcast.tsx` (exact names TBD in planning, per D-02 scope) | component                | request-response                                    | `components/liveGameUi/scoreDisplay.tsx` (flat, no sub-components) or `components/liveGameUi/pauseModal/` (folder, has sub-components) — pick based on complexity | role-match    |
| `lib/gamePlay.tsx` (delete, atomic cutover)                                                                             | provider                 | n/a                                                 | —                                                                                                                                                                 | n/a           |
| `components/liveGameUi/tacticalPrompts.tsx` (modify: update type import path)                                           | component                | request-response                                    | —                                                                                                                                                                 | exact (self)  |
| `components/liveGameUi/scoreDisplay.tsx` (modify: update type import path)                                              | component                | request-response                                    | —                                                                                                                                                                 | exact (self)  |
| `components/liveGameUi/playerStatsPanel.tsx` (modify: update type import path)                                          | component                | request-response                                    | —                                                                                                                                                                 | exact (self)  |
| `components/liveGameUi/fieldVisualization.tsx` (modify: update type import path)                                        | component                | request-response                                    | —                                                                                                                                                                 | exact (self)  |
| `components/liveGameUi/pauseModal/pauseModal.tsx` + `.test.tsx` (modify: update type import path)                       | component                | request-response                                    | —                                                                                                                                                                 | exact (self)  |
| `routes/game.$gameId.tsx` (modify: update type import path)                                                             | route                    | request-response                                    | —                                                                                                                                                                 | exact (self)  |
| `lib/__tests__/gameStaticContext.test.tsx` etc. (new, one per context)                                                  | test                     | n/a                                                 | `lib/__tests__/onboarding.test.tsx`                                                                                                                               | exact         |
| `components/liveGameUi/liveGameBroadcast.test.tsx` (new — none exists today)                                            | test                     | n/a                                                 | `components/liveGameUi/pauseModal/pauseModal.test.tsx`                                                                                                            | role-match    |

## Pattern Assignments

### `lib/gamePlay/gameStaticContext.tsx` (provider, CRUD/load-once)

**Analog:** `packages/frontend/src/lib/franchise.tsx` (450 lines, real working context module — closest thing in the codebase to a "loads once, rarely updates" context)

**Imports pattern** (franchise.tsx lines 9-20):

```typescript
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';

import { useAuth } from './auth';
import { env } from './env';
```

**Context module shape** (franchise.tsx lines 40-90, 196-450) — this is the pattern to copy for
_every_ one of the 5 new context files, not just the static one:

```typescript
export interface FranchiseState { /* state fields only */ }
export interface FranchiseContextValue extends FranchiseState { /* + action fns */ }

const defaultFranchiseContext: FranchiseContextValue = { /* safe no-op defaults */ };
const FranchiseContext = createContext<FranchiseContextValue>(defaultFranchiseContext);

interface FranchiseProviderProps { children: ReactNode; }

export function FranchiseProvider({ children }: FranchiseProviderProps) {
  const [state, setState] = useState<FranchiseState>({ /* ... */ });
  // ...effects, callbacks...
  const value: FranchiseContextValue = { ...state, selectFranchise, clearFranchise, refreshFranchise };
  return <FranchiseContext.Provider value={value}>{children}</FranchiseContext.Provider>;
}

export function useFranchise(): FranchiseContextValue {
  const context = useContext(FranchiseContext);
  if (context === undefined) {
    throw new Error('useFranchise must be used within a FranchiseProvider');
  }
  return context;
}

export default FranchiseProvider;
```

**IMPORTANT deviation to flag for planner:** `franchise.tsx`/`auth.tsx`/`onboarding.tsx` build the
`value` object as a plain inline spread (`const value = { ...state, ... }`) with **no `useMemo`**.
04-RESEARCH.md's Pattern 1/Pattern 3 (React Context Module Pattern, memoized values) explicitly
recommends `useMemo` to prevent unnecessary re-renders — which is the entire point of this phase.
The existing codebase convention and the phase's performance goal are in tension here. Recommend
following RESEARCH.md's memoization guidance for the new split contexts (especially
`gameActionsContext.tsx`, which must have fully stable references) even though it diverges from
the flat-spread style in `auth.tsx`/`franchise.tsx`. Flag this explicitly in the plan.

---

### `lib/gamePlay/gameActionsContext.tsx` (provider, event-driven/stable actions)

**Analog:** `packages/frontend/src/lib/auth.tsx` (439 lines) — closest existing example of a
context whose value is dominated by action functions (`signUp`, `signIn`, `signOut`,
`refreshSession`, `clearError`, `clearSessionExpired`), all wrapped in `useCallback`.

**Auth/action pattern** (auth.tsx lines 264-298, representative of all 6 actions):

```typescript
const signUp = useCallback(
  async (email: string, password: string): Promise<{ error: AuthError | null }> => {
    if (!state.isConfigured) {
      const error = { message: 'Supabase is not configured', status: 500 } as AuthError;
      setState((prev) => ({ ...prev, error }));
      return { error };
    }
    setState((prev) => ({ ...prev, isLoading: true, error: null }));
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setState((prev) => ({ ...prev, isLoading: false, error }));
      return { error };
    }
    setState((prev) => ({ ...prev, isLoading: false }));
    return { error: null };
  },
  [state.isConfigured]
);
```

**Source of the 13 actions to migrate** — `lib/gamePlay.tsx`:

- `initializeGame` (line 1046, async, largest action)
- `handleCoinTossChoices` (line 1281)
- `startGame` (line 2393)
- `proceedToKickoff` (line 2418)
- `proceedToGamePlay` (line 2539)
- `pauseGame` (line 2649) — also does a side-effect `fetch()` call, not just `setState`
- `resumeGame` (line 2672)
- `playNextPlay` (line 2707)
- `setSimulationSpeed` (line 2714)
- `submitDecision` (line 2733) — most complex, has internal AI-auto-decide branch
- `resetGame` (line 2828)
- `simulateInstantly` (line 2845, async)
- `toggleAiDecisionMaker` (line 2898)

**Concrete excerpt — side-effecting action with fetch call** (gamePlay.tsx lines 2649-2667,
`pauseGame`) — shows the pattern of firing a background-simulation-pause API call from inside a
`setState` updater:

```typescript
const pauseGame = useCallback(() => {
  if (playIntervalRef.current) {
    clearTimeout(playIntervalRef.current);
    playIntervalRef.current = null;
  }
  setState((prev) => {
    if (prev.currentWeek) {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
      fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/pause-background-simulation`, {
        method: 'POST',
      }).catch((error) => {
        console.error('[GamePlay] Error pausing background simulations:', error);
      });
    }
    return { ...prev, isPaused: true };
  });
}, []);
```

**Cross-context dependency risk to flag:** Several actions read/write fields that this phase
assigns to _other_ contexts (e.g. `pauseGame` reads `currentWeek`, which the discretion section
buckets as static/rarely-changing; `submitDecision` reads `gameState` and `tacticalPrompt`, which
live in the "live state"/"UI state" contexts respectively). Since all 13 actions currently share
one `useState`/`stateRef`, splitting them into a separate `ActionsContext` means the actions
either need direct access to sibling contexts' setters (composition-root wiring in
`gamePlayProvider.tsx`) or a shared internal state manager passed down — this is the crux of
implementation complexity for D-01's atomic cutover and should be called out as a risk in the
plan, not something to solve implicitly.

---

### `lib/gamePlay/gameUiStateContext.tsx` (provider, event-driven)

**Analog:** `packages/frontend/src/lib/onboarding.tsx` (513 lines) — closest existing context with
mixed transient UI/phase state and localStorage-backed fallback logic (structurally similar to
handling `ceremonyPhase`, `coinTossResult`, `kickoffResult` transitions). Read via
`lib/__tests__/onboarding.test.tsx` for the corresponding test-analog pattern (mocking `useAuth`,
`env`, `localStorage`, using `renderHook`/`act`).

**Test pattern** (`lib/__tests__/onboarding.test.tsx` lines 1-34):

```typescript
import { render, screen, waitFor, renderHook, act } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Mock } from 'vitest';

import { OnboardingProvider, useOnboarding } from '../onboarding';

vi.mock('@/lib/env', () => ({ env: { apiUrl: 'http://localhost:3000' } }));
vi.mock('@/lib/auth', () => ({ useAuth: vi.fn() }));
import { useAuth } from '@/lib/auth';

const createWrapper = () => {
  return ({ children }: { children: ReactNode }) => (
    <OnboardingProvider>{children}</OnboardingProvider>
  );
};
```

Apply this same structure to each of the 5 new context test files under `lib/__tests__/`
(matching the codebase's convention of a shared `lib/__tests__/` directory for `lib/` module
tests, distinct from the co-located `*.test.tsx` convention used for components).

---

### `lib/gamePlay/gameLiveStateContext.tsx` and `gamePlaysContext.tsx` (provider, streaming)

**No direct existing analog** — no context in the codebase today handles a high-frequency
(12-30 updates/minute) streaming update pattern; `auth.tsx`/`franchise.tsx`/`onboarding.tsx` are
all low-frequency. Use RESEARCH.md's Pattern 2 (Split Context by Update Frequency, lines 129-152)
and Pattern 1 (Context Module Pattern) as the primary reference, combined with the
`FranchiseProvider`/`AuthProvider` module shape shown above for file structure. This is the
clearest case where RESEARCH.md's `useMemo`-based patterns should be followed over the (lower
frequency, non-memoized) real analogs, since these two contexts are exactly the ones causing the
12-30 re-renders/minute problem this phase exists to fix.

**Source state fields to migrate** — `lib/gamePlay.tsx` `GamePlayState` (lines 90-141):

- Live state: `gameState`, `homeTeamStats`, `awayTeamStats`, `playerStats`, `lastPlayOutcome`
- Plays: `plays: SimulationEvent[]` (append-only array, grows every play)

---

### `components/liveGameUi/liveGameBroadcast.tsx` (component, request-response) — orchestrator to trim

**Analog:** itself (structure to preserve) + `components/liveGameUi/coinTossModal/coinTossModal.tsx`
for how conditionally-rendered ceremony/modal orchestration should look once extracted.

**Current consumer pattern to replace** (liveGameBroadcast.tsx lines 20-85):

```typescript
import { useGamePlay, GamePlayProvider, type TeamInfo } from '@/lib/gamePlay';
// ...
function LiveGameBroadcastInner({ gameId, homeTeam, awayTeam, stadium, userTeamId, className }: LiveGameBroadcastProps) {
  const navigate = useNavigate();
  const {
    gameState, plays, homeTeamStats, awayTeamStats, playerStats,
    isPlaying, isPaused, isLoading, isAwaitingDecision, tacticalPrompt, speed, error,
    ceremonyPhase, coinTossResult, kickoffResult, backgroundGames, currentWeek, aiDecisionMaker,
    initializeGame, handleCoinTossChoices, startGame, proceedToKickoff, proceedToGamePlay,
    pauseGame, resumeGame, playNextPlay, setSimulationSpeed, submitDecision,
    simulateInstantly, toggleAiDecisionMaker,
  } = useGamePlay();
```

This single `useGamePlay()` call is the thing being split into 5 separate hook calls
(`useGameStatic()`, `useGameLiveState()`, `useGamePlays()`, `useGameUiState()`,
`useGameActions()`), each destructured separately.

**Composition-root wrapping pattern to replace** (liveGameBroadcast.tsx lines 801-812):

```typescript
export function LiveGameBroadcast(props: LiveGameBroadcastProps) {
  return (
    <GamePlayProvider>
      <LiveGameBroadcastInner {...props} />
    </GamePlayProvider>
  );
}
```

Replace `<GamePlayProvider>` with the new composing `<GamePlayProvider>` from
`lib/gamePlay/gamePlayProvider.tsx`, which nests the 5 split providers (mirrors STYLE_GUIDE.md's
own "Compose in provider" example — see Shared Patterns below).

**Existing sub-component consumption pattern (prop-drilling, keep this shape for already-extracted
components per D-02)** (liveGameBroadcast.tsx lines 471-480, 525-539, 584-613):

```typescript
<ScoreDisplay
  homeTeam={homeTeam}
  awayTeam={awayTeam}
  score={gameState?.score ?? null}
  clock={gameState?.clock ?? null}
  homeTimeouts={gameState?.homeTimeouts ?? 3}
  awayTimeouts={gameState?.awayTimeouts ?? 3}
  isHomePossession={isHomePossession}
  isPaused={isPaused}
/>
...
<GameControls
  isPlaying={isPlaying} isPaused={isPaused} isLoading={isLoading} speed={speed}
  phase={gameState?.phase ?? 'pre_game'} ceremonyPhase={ceremonyPhase}
  onStart={startGame} onPause={handlePauseButtonClick} onResume={resumeGame}
  onNextPlay={playNextPlay} onSpeedChange={setSimulationSpeed}
  onSimulateInstantly={simulateInstantly}
/>
```

`scoreDisplay.tsx`, `fieldVisualization.tsx`, `weekScoreboard.tsx`, `tacticalPrompts.tsx`
(`GameControls`), and the three modals all receive data as **props**, not via direct context
consumption — per D-02 this shape stays as-is. Only the orchestrator (`liveGameBroadcast.tsx`)
needs to switch from one `useGamePlay()` call to five hook calls, then pass the same values down
as props as it does today.

---

### Type-import consumers (modify only: update import path)

**Analog:** self (no pattern change needed, just import path)

6 files currently do `import type { TeamInfo, TacticalPrompt } from '@/lib/gamePlay'` and must be
repointed once these types move to `lib/gamePlay/types.ts` (or wherever `GamePlayState`'s
constituent types land):

- `components/liveGameUi/tacticalPrompts.tsx:13` — `import type { TacticalPrompt, TeamInfo } from '@/lib/gamePlay';`
- `components/liveGameUi/scoreDisplay.tsx:10` — `import type { TeamInfo } from '@/lib/gamePlay';`
- `components/liveGameUi/playerStatsPanel.tsx:14` — `import type { TeamInfo } from '@/lib/gamePlay';`
- `components/liveGameUi/fieldVisualization.tsx:10` — `import type { TeamInfo } from '@/lib/gamePlay';`
- `components/liveGameUi/pauseModal/pauseModal.tsx:22` — `import type { TeamInfo, TacticalPrompt } from '@/lib/gamePlay';`
- `components/liveGameUi/pauseModal/pauseModal.test.tsx` — same
- `routes/game.$gameId.tsx:15` — `import type { TeamInfo } from '@/lib/gamePlay';`

**Why this matters for planning:** D-01 frames the cutover as "gamePlay.tsx and its single
consumer (liveGameBroadcast.tsx)" but that undercounts blast radius — these 7 files are also
`@/lib/gamePlay` consumers today, just for types rather than the context/hook. No barrel
re-exports are allowed (STYLE_GUIDE.md), so these types need a real new home
(e.g. `lib/gamePlay/types.ts`) and all 7 import paths must be updated in the same atomic cutover,
or these files will fail to compile.

## Shared Patterns

### Context Module Shape (Provider + Hook + Types co-located per file)

**Source:** `packages/frontend/src/lib/auth.tsx`, `packages/frontend/src/lib/franchise.tsx`
**Apply to:** All 5 new context files in `lib/gamePlay/`

```typescript
export interface XState {
  /* ... */
}
export interface XContextValue extends XState {
  /* action fns, if this context has any */
}
const defaultXContext: XContextValue = {
  /* safe no-op defaults, never undefined */
};
const XContext = createContext<XContextValue>(defaultXContext);
export function XProvider({ children }: { children: ReactNode }) {
  /* ... */
}
export function useX(): XContextValue {
  const context = useContext(XContext);
  if (context === undefined) {
    throw new Error('useX must be used within a XProvider');
  }
  return context;
}
export default XProvider;
```

### Composing Multiple Providers

**Source:** `docs/STYLE_GUIDE.md` lines 566-583 (aspirational example, no real analog exists yet
— this phase is the first to implement it)

```typescript
const GameStateContext = createContext<GameState>(null);
const GameActionsContext = createContext<GameActions>(null);
const GameUIContext = createContext<UIState>(null);

function GameProvider({ children }: { children: ReactNode }) {
  return (
    <GameStateProvider>
      <GameActionsProvider>
        <GameUIProvider>
          {children}
        </GameUIProvider>
      </GameActionsProvider>
    </GameStateProvider>
  );
}
```

Apply this shape in `lib/gamePlay/gamePlayProvider.tsx`, nesting all 5 split providers. Note this
STYLE_GUIDE.md example takes no external state/props — but the real `GamePlayProvider` today
takes none either (state is initialized internally and driven by `initializeGame(gameId, ...)`
called from an effect in the consumer), so no prop-threading concern here.

### Context Value Memoization (RESEARCH.md recommendation vs. existing convention)

**Source:** 04-RESEARCH.md lines 371-396 (Pattern: Memoized Context Value with Stable Functions)
**Apply to:** `gameLiveStateContext.tsx`, `gamePlaysContext.tsx`, `gameActionsContext.tsx`
especially — these are the highest-value targets for memoization since they change frequently
(live state, plays) or must never change reference (actions).

```typescript
const value = useMemo(
  () => ({
    initializeGame,
    startGame,
    pauseGame,
    resumeGame /* ...all other actions */,
  }),
  [initializeGame, startGame, pauseGame, resumeGame /* ... */]
);
```

**Conflict to resolve during planning:** the real codebase analogs (`auth.tsx`, `franchise.tsx`,
`onboarding.tsx`) do NOT do this — they spread `{ ...state, action1, action2 }` inline on every
render with no `useMemo`. Since this phase's whole purpose is reducing re-renders, follow
RESEARCH.md here rather than the un-memoized analogs, but call this decision out explicitly in
the plan rather than silently diverging from established convention.

### Test Location Convention for `lib/` Context Modules

**Source:** `packages/frontend/src/lib/__tests__/onboarding.test.tsx`
**Apply to:** All 5 new context test files — place in `lib/__tests__/`, not co-located
next to each context file (this differs from the component convention of co-located
`componentName.test.tsx`, which is what `coinTossModal.test.tsx` / `pauseModal.test.tsx` /
`weekScoreboard.test.tsx` / `kickoffModal.test.tsx` follow for components).

### Component Prop-Drilling (keep for already-extracted components)

**Source:** `components/liveGameUi/liveGameBroadcast.tsx` lines 471-613 (current call sites for
`ScoreDisplay`, `FieldVisualization`, `GameControls`, `WeekScoreboard`, `PauseModal`)
**Apply to:** No change needed for these 7 already-extracted components (D-02) — they keep
consuming data via props, not via the new hooks directly. Only `liveGameBroadcast.tsx` itself
(and any new sub-components carved out of its remaining orchestration logic) should call the new
`useGameStatic()`/`useGameLiveState()`/`useGamePlays()`/`useGameUiState()`/`useGameActions()`
hooks.

## No Analog Found

| File                                                                                                                                | Role      | Data Flow        | Reason                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------- | --------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/gamePlay/gamePlayProvider.tsx` (composing provider nesting 5 sub-providers)                                                    | provider  | request-response | No existing module in this codebase composes more than one context provider today; use STYLE_GUIDE.md's aspirational example (Shared Patterns above) as the only reference                                                                                                                                                                                                                              |
| `lib/gamePlay/gameLiveStateContext.tsx`, `gamePlaysContext.tsx`                                                                     | provider  | streaming        | No existing context handles high-frequency (12-30/min) streaming updates; `auth.tsx`/`franchise.tsx`/`onboarding.tsx` are all low-frequency. Use RESEARCH.md Pattern 2 + Pattern 3 instead.                                                                                                                                                                                                             |
| New orchestration sub-component(s) carved out of remaining `liveGameBroadcast.tsx` logic (exact scope set during planning per D-02) | component | request-response | Cannot name a specific analog until planning determines exactly what orchestration logic remains after using existing `scoreDisplay.tsx`/`fieldVisualization.tsx`/`weekScoreboard.tsx`/`tacticalPrompts.tsx`/modals as-is; use `scoreDisplay.tsx` (flat) or `pauseModal/` (folder with sub-components) as the structural template depending on whether the extracted piece needs its own sub-components |
| `components/liveGameUi/liveGameBroadcast.test.tsx`                                                                                  | test      | n/a              | No test file exists for this component today (verified: only `coinTossModal.test.tsx`, `weekScoreboard.test.tsx`, `pauseModal.test.tsx`, `kickoffModal.test.tsx` exist under `liveGameUi/`) — use `pauseModal/pauseModal.test.tsx` as the closest component-test structural analog                                                                                                                      |

## Metadata

**Analog search scope:** `packages/frontend/src/lib/`, `packages/frontend/src/components/liveGameUi/`, `packages/frontend/src/routes/`, `docs/STYLE_GUIDE.md`
**Files scanned:** `lib/gamePlay.tsx` (3,137 lines, targeted reads), `lib/auth.tsx` (439 lines, full), `lib/franchise.tsx` (450 lines, full), `lib/__tests__/onboarding.test.tsx` (partial), `components/liveGameUi/liveGameBroadcast.tsx` (814 lines, targeted reads), `components/liveGameUi/scoreDisplay.tsx` (partial), `docs/STYLE_GUIDE.md` (partial), plus grep-based discovery of all 7 `@/lib/gamePlay` type-import consumers
**Pattern extraction date:** 2026-07-18
