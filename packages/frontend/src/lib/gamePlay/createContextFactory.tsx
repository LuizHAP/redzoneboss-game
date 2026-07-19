/**
 * Context factory for the gamePlay split-context architecture.
 *
 * Produces a `[Provider, useSlice]` pair for one update-frequency slice of the
 * former monolithic `lib/gamePlay.tsx`. Every slice context in this directory
 * is built from this factory so all five share one API, one guard-error
 * wording, and one DevTools naming scheme.
 *
 * MEMOIZATION BOUNDARY — read before changing this file:
 * The Provider here is a deliberate pass-through; it does NOT memoize or
 * diff the `value` it receives. Slice memoization is owned by the composing
 * `gamePlayProvider.tsx`, which derives each slice with `useMemo` off the
 * engine state so that a live-state-only update leaves the static/actions
 * slice object references untouched. Keeping the dedupe in exactly one place
 * means reference equality of a slice is a property of the composing
 * provider's dependency arrays — inspectable in one file — rather than an
 * implicit deep-compare hidden in every Provider.
 */

import { createContext, useContext, type FC, type ReactElement, type ReactNode } from 'react';

/** Props accepted by every factory-produced slice Provider. */
export interface SliceProviderProps<T> {
  /** The slice value. Memoize this upstream — the Provider passes it through. */
  value: T;
  children: ReactNode;
}

/**
 * Create a typed slice context.
 *
 * @param name Slice name in PascalCase, e.g. `GameStatic`. Drives the hook's
 *   guard-error text (`useGameStatic must be used within a GamePlayProvider`)
 *   and the React DevTools display names.
 * @returns `[Provider, useSlice]` — the Provider requires a `value`; the hook
 *   throws when called outside the Provider, so consumers get a non-nullable
 *   value and never need to null-check the context itself.
 */
export function createContextFactory<T>(
  name: string
): readonly [FC<SliceProviderProps<T>>, () => T] {
  const Context = createContext<T | undefined>(undefined);
  Context.displayName = `${name}Context`;

  function SliceProvider({ value, children }: SliceProviderProps<T>): ReactElement {
    return <Context.Provider value={value}>{children}</Context.Provider>;
  }
  SliceProvider.displayName = `${name}Provider`;

  function useSlice(): T {
    const context = useContext(Context);
    if (context === undefined) {
      throw new Error(`use${name} must be used within a GamePlayProvider`);
    }
    return context;
  }

  return [SliceProvider, useSlice] as const;
}
