/**
 * Franchise Context and Provider
 *
 * This module provides franchise selection state management using React Context,
 * with database persistence for the selected franchise. Franchise data is stored
 * per user and requires authentication.
 */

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

/**
 * Selected franchise data structure
 */
export interface SelectedFranchise {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: 'AFC' | 'NFC';
  division: 'North' | 'South' | 'East' | 'West';
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
}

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

/**
 * Props for the FranchiseProvider component
 */
interface FranchiseProviderProps {
  children: ReactNode;
}

/**
 * Helper to get the API base URL
 */
function getApiUrl(endpoint: string): string {
  const baseUrl = env.apiUrl.endsWith('/') ? env.apiUrl.slice(0, -1) : env.apiUrl;
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${baseUrl}${path}`;
}

/**
 * Fetch user's selected franchise (favorite team) from database
 */
async function fetchUserFranchise(userId: string): Promise<SelectedFranchise | null> {
  try {
    const response = await fetch(getApiUrl(`/users/${userId}/team`));
    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    // API returns data.data.favoriteTeam (not .team)
    if (data.success && data.data.favoriteTeam) {
      const team = data.data.favoriteTeam;
      return {
        id: team.id,
        name: team.name,
        city: team.city,
        abbreviation: team.abbreviation,
        conference: team.conference,
        division: team.division,
        primaryColor: team.primaryColor,
        secondaryColor: team.secondaryColor,
        logoUrl: team.logoUrl,
      };
    }
    return null;
  } catch (error) {
    console.error('[Franchise] Error fetching user franchise:', error);
    throw error;
  }
}

/**
 * Save user's selected franchise (favorite team) to database
 */
async function saveUserFranchise(userId: string, teamId: string): Promise<void> {
  console.log('[Franchise] saveUserFranchise called with userId:', userId, 'teamId:', teamId);
  const apiUrl = getApiUrl(`/users/${userId}/team`);
  console.log('[Franchise] API URL:', apiUrl);

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ teamId }),
  });

  console.log('[Franchise] POST response status:', response.status);

  if (!response.ok) {
    console.log('[Franchise] POST failed, trying PUT');
    // If team already set, try to update it
    if (response.status === 400 || response.status === 409) {
      const updateResponse = await fetch(apiUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId }),
      });
      console.log('[Franchise] PUT response status:', updateResponse.status);
      if (!updateResponse.ok) {
        const errorData = await updateResponse.json().catch(() => ({}));
        console.error('[Franchise] PUT failed with error:', errorData);
        throw new Error(errorData.error?.message || `HTTP error! status: ${updateResponse.status}`);
      }
      console.log('[Franchise] PUT succeeded');
      return;
    }
    const errorData = await response.json().catch(() => ({}));
    console.error('[Franchise] POST failed with error:', errorData);
    throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
  }
  console.log('[Franchise] POST succeeded');
}

/**
 * Clear user's selected franchise from database
 */
async function clearUserFranchise(userId: string): Promise<void> {
  const response = await fetch(getApiUrl(`/users/${userId}/team`), {
    method: 'DELETE',
  });

  if (!response.ok && response.status !== 404) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
  }
}

/**
 * Franchise Provider Component
 *
 * Manages franchise selection state with database persistence.
 * Requires user authentication to load and save franchise data.
 */
export function FranchiseProvider({ children }: FranchiseProviderProps) {
  const { user, isLoading: authLoading, isConfigured } = useAuth();
  const [state, setState] = useState<FranchiseState>({
    selectedFranchise: null,
    isLoading: true,
    hasSelectedFranchise: false,
    error: null,
    isAuthenticated: false,
  });

  // Track the last user ID to detect auth changes
  const lastUserIdRef = useRef<string | null>(null);
  // Track pending save operations for optimistic updates
  const pendingSaveRef = useRef<AbortController | null>(null);

  // Determine if user is authenticated
  const isAuthenticated = isConfigured && !!user;
  const userId = user?.id || null;

  /**
   * Load selected franchise from database when user authenticates
   */
  useEffect(() => {
    // Skip if auth is still loading
    if (authLoading) return;

    // Handle user logout - clear franchise data
    if (!isAuthenticated && lastUserIdRef.current !== null) {
      console.log('[Franchise] User logged out, clearing franchise data');
      lastUserIdRef.current = null;
      setState({
        selectedFranchise: null,
        isLoading: false,
        hasSelectedFranchise: false,
        error: null,
        isAuthenticated: false,
      });
      return;
    }

    // No user authenticated - set loading false and return
    if (!isAuthenticated || !userId) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        isAuthenticated: false,
      }));
      return;
    }

    // Skip if same user already loaded
    if (lastUserIdRef.current === userId) return;

    lastUserIdRef.current = userId;

    const loadFranchise = async () => {
      try {
        setState((prev) => ({ ...prev, isLoading: true, error: null, isAuthenticated: true }));

        const franchise = await fetchUserFranchise(userId);

        setState({
          selectedFranchise: franchise,
          isLoading: false,
          hasSelectedFranchise: !!franchise,
          error: null,
          isAuthenticated: true,
        });

        if (franchise) {
          console.log('[Franchise] Loaded for user:', franchise.city, franchise.name);
        }
      } catch (error) {
        console.error('[Franchise] Error loading franchise:', error);
        setState({
          selectedFranchise: null,
          isLoading: false,
          hasSelectedFranchise: false,
          error: 'Failed to load franchise data',
          isAuthenticated: true,
        });
      }
    };

    loadFranchise().catch((err) => console.error('[Franchise] loadFranchise:', err));
  }, [authLoading, isAuthenticated, userId]);

  /**
   * Select a franchise and persist to database
   */
  const selectFranchise = useCallback(
    async (franchise: SelectedFranchise) => {
      console.log(
        '[Franchise] selectFranchise called with:',
        franchise.city,
        franchise.name,
        'User ID:',
        userId,
        'Is authenticated:',
        isAuthenticated
      );

      // Require authentication
      if (!userId) {
        console.error('[Franchise] Cannot select franchise: user not authenticated');
        setState((prev) => ({
          ...prev,
          error: 'You must be signed in to select a franchise',
        }));
        return;
      }

      // Cancel any pending save operation
      if (pendingSaveRef.current) {
        pendingSaveRef.current.abort();
      }

      // Optimistic update
      setState((prev) => ({
        ...prev,
        selectedFranchise: franchise,
        hasSelectedFranchise: true,
        error: null,
      }));

      console.log('[Franchise] Optimistic update applied, calling saveUserFranchise');

      try {
        // Create abort controller for this save operation
        const abortController = new AbortController();
        pendingSaveRef.current = abortController;

        await saveUserFranchise(userId, franchise.id);

        // Clear pending ref if this operation completed successfully
        if (pendingSaveRef.current === abortController) {
          pendingSaveRef.current = null;
        }

        console.log('[Franchise] Franchise saved successfully to database');
      } catch (error) {
        // Check if this was an aborted request
        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }

        console.error('[Franchise] Error saving to database:', error);

        setState((prev) => ({
          ...prev,
          error: 'Failed to save franchise selection',
        }));
      }
    },
    [userId, isAuthenticated]
  );

  /**
   * Clear the selected franchise
   */
  const clearFranchise = useCallback(async () => {
    // Require authentication
    if (!userId) {
      console.error('[Franchise] Cannot clear franchise: user not authenticated');
      return;
    }

    // Cancel any pending save operation
    if (pendingSaveRef.current) {
      pendingSaveRef.current.abort();
      pendingSaveRef.current = null;
    }

    // Optimistic update
    setState((prev) => ({
      ...prev,
      selectedFranchise: null,
      hasSelectedFranchise: false,
      error: null,
    }));

    console.log('[Franchise] Cleared selection');

    try {
      await clearUserFranchise(userId);
      console.log('[Franchise] Cleared from database');
    } catch (error) {
      console.error('[Franchise] Error clearing from database:', error);
      setState((prev) => ({
        ...prev,
        error: 'Failed to clear franchise selection',
      }));
    }
  }, [userId]);

  /**
   * Refresh franchise from database
   * Useful for syncing across tabs or after reconnection
   */
  const refreshFranchise = useCallback(async () => {
    // Require authentication
    if (!userId) {
      return;
    }

    try {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      const franchise = await fetchUserFranchise(userId);

      setState((prev) => ({
        ...prev,
        selectedFranchise: franchise,
        isLoading: false,
        hasSelectedFranchise: !!franchise,
        error: null,
      }));

      if (franchise) {
        console.log('[Franchise] Refreshed from database:', franchise.city, franchise.name);
      }
    } catch (error) {
      console.error('[Franchise] Error refreshing from database:', error);
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: 'Failed to refresh franchise data',
      }));
    }
  }, [userId]);

  const value: FranchiseContextValue = {
    ...state,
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
