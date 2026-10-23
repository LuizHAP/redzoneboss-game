/**
 * Franchise Context and Provider
 *
 * Holds the signed-in player's franchise as the server read it for the page, and changes it
 * through the game's Server Actions.
 */

import { useRouter } from 'next/navigation';
import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

import { useAuth } from './auth';

import { trackGameEvent } from '@game/lib/analytics/gameAnalytics';
import { chooseTeam } from '@game/server/actions/me/chooseTeam';
import { leaveTeam } from '@game/server/actions/me/leaveTeam';
import type { TeamSummary } from '@game/server/data/league/types';

export type SelectedFranchise = TeamSummary;

/**
 * Franchise context state interface
 */
export interface FranchiseState {
  /** Currently selected franchise */
  selectedFranchise: SelectedFranchise | null;
  /** Whether franchise data is being loaded */
  isLoading: boolean;
  /** Whether a franchise has been selected */
  hasSelectedFranchise: boolean;
  /** Error message if any operation failed */
  error: string | null;
  /** Whether the user is authenticated */
  isAuthenticated: boolean;
}

/**
 * Franchise context value interface
 */
export interface FranchiseContextValue extends FranchiseState {
  /** Select a franchise */
  selectFranchise: (franchise: SelectedFranchise) => Promise<void>;
  /** Clear the selected franchise */
  clearFranchise: () => Promise<void>;
  /** Refresh franchise from database */
  refreshFranchise: () => Promise<void>;
}

/**
 * Default franchise context value
 */
const defaultFranchiseContext: FranchiseContextValue = {
  selectedFranchise: null,
  isLoading: true,
  hasSelectedFranchise: false,
  error: null,
  isAuthenticated: false,
  selectFranchise: async () => {},
  clearFranchise: async () => {},
  refreshFranchise: async () => {},
};

/**
 * Franchise React Context
 */
const FranchiseContext = createContext<FranchiseContextValue>(defaultFranchiseContext);

interface FranchiseProviderProps {
  /** The signed-in player's team as the server read it for the page */
  team: SelectedFranchise | null;
  children: ReactNode;
}

export function FranchiseProvider({ team, children }: FranchiseProviderProps) {
  const { user, isLoading: authLoading, isConfigured } = useAuth();
  const router = useRouter();
  const [selected, setSelected] = useState<SelectedFranchise | null>(team);
  const [serverTeam, setServerTeam] = useState(team);
  const [error, setError] = useState<string | null>(null);

  // A page the server renders again (after a change or a refresh) brings the team it read.
  if (team !== serverTeam) {
    setServerTeam(team);
    setSelected(team);
  }

  const isAuthenticated = isConfigured && !!user;

  const selectFranchise = useCallback(
    async (franchise: SelectedFranchise) => {
      setSelected(franchise);
      setError(null);
      const result = await chooseTeam({ teamId: franchise.id });
      if (!result.ok) {
        setSelected(serverTeam);
        setError('Failed to save franchise selection');
        throw new Error(`Saving the franchise failed: ${result.error}`);
      }
      trackGameEvent('franchise_chosen', { teamId: franchise.id });
    },
    [serverTeam]
  );

  const clearFranchise = useCallback(async () => {
    setSelected(null);
    setError(null);
    const result = await leaveTeam();
    if (!result.ok) {
      console.error('[Franchise] Error clearing franchise selection:', result.error);
      setError('Failed to clear franchise selection');
    }
  }, []);

  const refreshFranchise = useCallback(async () => {
    router.refresh();
  }, [router]);

  const selectedFranchise = isAuthenticated ? selected : null;
  const value: FranchiseContextValue = {
    selectedFranchise,
    isLoading: authLoading,
    hasSelectedFranchise: selectedFranchise !== null,
    error,
    isAuthenticated,
    selectFranchise,
    clearFranchise,
    refreshFranchise,
  };

  return <FranchiseContext.Provider value={value}>{children}</FranchiseContext.Provider>;
}

/**
 * Hook to access franchise context
 *
 * @throws Error if used outside of FranchiseProvider
 */
export function useFranchise(): FranchiseContextValue {
  const context = useContext(FranchiseContext);
  if (context === undefined) {
    throw new Error('useFranchise must be used within a FranchiseProvider');
  }
  return context;
}

export default FranchiseProvider;
