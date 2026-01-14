/**
 * Onboarding Context and Provider
 *
 * This module provides onboarding state management using React Context,
 * with database persistence for authenticated users and localStorage fallback
 * for guest users. Manages tutorial progress, completion status, and active state.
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
import { env } from './env';
import { useAuth } from './auth';

/**
 * Tutorial progress data structure
 * Maps topic IDs to arrays of completed step IDs
 */
export interface TutorialProgress {
  [topicId: string]: string[];
}

/**
 * Onboarding context state interface
 */
export interface OnboardingState {
  /** Whether the user is a first-time user (hasn't completed tutorial) */
  isFirstTimeUser: boolean;
  /** Current tutorial step ID (format: "topicId:stepId") */
  currentStep: string | null;
  /** Completed steps by topic */
  completedSteps: TutorialProgress;
  /** Whether the tutorial is currently active */
  isTutorialActive: boolean;
  /** Whether onboarding data is being loaded */
  isLoading: boolean;
  /** Error message if any operation failed */
  error: string | null;
  /** Whether the user is authenticated */
  isAuthenticated: boolean;
}

/**
 * Onboarding context value interface
 */
export interface OnboardingContextValue extends OnboardingState {
  /** Start the tutorial */
  startTutorial: (topicId?: string, stepId?: string) => void;
  /** Stop/pause the tutorial */
  stopTutorial: () => void;
  /** Navigate to a specific tutorial step */
  goToStep: (topicId: string, stepId: string) => void;
  /** Mark a step as completed */
  completeStep: (topicId: string, stepId: string) => Promise<void>;
  /** Mark the entire tutorial as complete */
  completeTutorial: () => Promise<void>;
  /** Reset tutorial progress (for replay) */
  resetTutorial: () => Promise<void>;
  /** Refresh onboarding state from backend */
  refreshOnboarding: () => Promise<void>;
}

/**
 * Default onboarding context value
 */
const defaultOnboardingContext: OnboardingContextValue = {
  isFirstTimeUser: true,
  currentStep: null,
  completedSteps: {},
  isTutorialActive: false,
  isLoading: true,
  error: null,
  isAuthenticated: false,
  startTutorial: () => { },
  stopTutorial: () => { },
  goToStep: () => { },
  completeStep: async () => { },
  completeTutorial: async () => { },
  resetTutorial: async () => { },
  refreshOnboarding: async () => { },
};

/**
 * Onboarding React Context
 */
const OnboardingContext = createContext<OnboardingContextValue>(defaultOnboardingContext);

/**
 * Props for the OnboardingProvider component
 */
interface OnboardingProviderProps {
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
 * LocalStorage keys for guest user data
 */
const STORAGE_KEYS = {
  HAS_COMPLETED_TUTORIAL: 'onboarding_completed',
  TUTORIAL_PROGRESS: 'onboarding_progress',
  LAST_TUTORIAL_STEP: 'onboarding_last_step',
} as const;

/**
 * Get onboarding data from localStorage (for guest users)
 * NOTE: Currently unused but kept for potential future use
 */
// @ts-ignore - Unused function kept for potential future use
function _getLocalOnboardingData(): {
  hasCompletedTutorial: boolean;
  tutorialProgress: TutorialProgress | null;
  lastTutorialStep: string | null;
} {
  try {
    const hasCompleted = localStorage.getItem(STORAGE_KEYS.HAS_COMPLETED_TUTORIAL) === 'true';
    const progressStr = localStorage.getItem(STORAGE_KEYS.TUTORIAL_PROGRESS);
    const lastStep = localStorage.getItem(STORAGE_KEYS.LAST_TUTORIAL_STEP);

    let progress: TutorialProgress | null = null;
    if (progressStr) {
      try {
        progress = JSON.parse(progressStr);
      } catch {
        progress = null;
      }
    }

    return {
      hasCompletedTutorial: hasCompleted,
      tutorialProgress: progress,
      lastTutorialStep: lastStep,
    };
  } catch (error) {
    console.log('[Onboarding] Error reading localStorage:', error);
    return {
      hasCompletedTutorial: false,
      tutorialProgress: null,
      lastTutorialStep: null,
    };
  }
}

/**
 * Save onboarding data to localStorage (for guest users)
 */
function saveLocalOnboardingData(
  hasCompleted: boolean,
  progress: TutorialProgress | null,
  lastStep: string | null
): void {
  try {
    localStorage.setItem(STORAGE_KEYS.HAS_COMPLETED_TUTORIAL, hasCompleted.toString());
    if (progress) {
      localStorage.setItem(STORAGE_KEYS.TUTORIAL_PROGRESS, JSON.stringify(progress));
    } else {
      localStorage.removeItem(STORAGE_KEYS.TUTORIAL_PROGRESS);
    }
    if (lastStep) {
      localStorage.setItem(STORAGE_KEYS.LAST_TUTORIAL_STEP, lastStep);
    } else {
      localStorage.removeItem(STORAGE_KEYS.LAST_TUTORIAL_STEP);
    }
  } catch (error) {
    console.warn('[Onboarding] Error saving to localStorage:', error);
  }
}

/**
 * Fetch user's onboarding status from backend
 */
async function fetchOnboardingStatus(userId: string): Promise<{
  hasCompletedTutorial: boolean;
  tutorialProgress: TutorialProgress | null;
  lastTutorialStep: string | null;
}> {
  try {
    const response = await fetch(getApiUrl(`/users/${userId}/onboarding`));
    if (!response.ok) {
      if (response.status === 404) {
        return {
          hasCompletedTutorial: false,
          tutorialProgress: null,
          lastTutorialStep: null,
        };
      }
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    if (data.success && data.data) {
      return {
        hasCompletedTutorial: data.data.hasCompletedTutorial ?? false,
        tutorialProgress: data.data.tutorialProgress,
        lastTutorialStep: data.data.lastTutorialStep,
      };
    }
    return {
      hasCompletedTutorial: false,
      tutorialProgress: null,
      lastTutorialStep: null,
    };
  } catch (error) {
    console.error('[Onboarding] Error fetching onboarding status:', error);
    throw error;
  }
}

/**
 * Update user's onboarding progress in backend
 */
async function updateOnboardingProgress(
  userId: string,
  progress: TutorialProgress,
  lastStep: string
): Promise<void> {
  const response = await fetch(getApiUrl(`/users/${userId}/onboarding`), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tutorialProgress: progress,
      lastTutorialStep: lastStep,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
  }
}

/**
 * Mark tutorial as complete in backend
 */
async function completeOnboarding(userId: string): Promise<void> {
  const response = await fetch(getApiUrl(`/users/${userId}/onboarding/complete`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `HTTP error! status: ${response.status}`);
  }
}

/**
 * Onboarding Provider Component
 *
 * Manages onboarding state with database persistence for authenticated users
 * and localStorage fallback for guest users.
 */
export function OnboardingProvider({ children }: OnboardingProviderProps) {
  const { user, isLoading: authLoading, isConfigured } = useAuth();
  const [state, setState] = useState<OnboardingState>({
    isFirstTimeUser: true,
    currentStep: null,
    completedSteps: {},
    isTutorialActive: false,
    isLoading: true,
    error: null,
    isAuthenticated: false,
  });

  // Track the last user ID to detect auth changes
  // NOTE: Currently unused but kept for potential future use
  // @ts-ignore - Unused ref kept for potential future use
  const _lastUserIdRef = useRef<string | null>(null);
  // Track pending save operations for optimistic updates
  const pendingSaveRef = useRef<AbortController | null>(null);

  // Determine if user is authenticated
  const isAuthenticated = isConfigured && !!user;
  const userId = user?.id || null;

  /**
   * Tutorial disabled - Always treat as completed
   */
  useEffect(() => {
    // Skip if auth is still loading
    if (authLoading) return;

    // Tutorial is disabled - always set as completed
    setState({
      isFirstTimeUser: false,
      currentStep: null,
      completedSteps: {},
      isTutorialActive: false,
      isLoading: false,
      error: null,
      isAuthenticated,
    });

    // Ensure localStorage also reflects this
    if (!isAuthenticated) {
      localStorage.setItem('onboarding_completed', 'true');
    }
  }, [authLoading, isAuthenticated]);

  /**
   * Start the tutorial - DISABLED
   */
  const startTutorial = useCallback(() => {
    // Tutorial is disabled - do nothing
    console.log('[Onboarding] Tutorial is disabled');
  }, []);

  /**
   * Stop/pause the tutorial - DISABLED
   */
  const stopTutorial = useCallback(() => {
    // Tutorial is disabled - do nothing
    console.log('[Onboarding] Tutorial is disabled');
  }, []);

  /**
   * Navigate to a specific tutorial step - DISABLED
   */
  const goToStep = useCallback(() => {
    // Tutorial is disabled - do nothing
    console.log('[Onboarding] Tutorial is disabled');
  }, []);

  /**
   * Mark a step as completed
   */
  const completeStep = useCallback(
    async (topicId: string, stepId: string) => {
      // Cancel any pending save operation
      if (pendingSaveRef.current) {
        pendingSaveRef.current.abort();
      }

      // Optimistic update
      setState((prev) => {
        const newCompletedSteps = { ...prev.completedSteps };
        if (!newCompletedSteps[topicId]) {
          newCompletedSteps[topicId] = [];
        }
        if (!newCompletedSteps[topicId].includes(stepId)) {
          newCompletedSteps[topicId] = [...newCompletedSteps[topicId], stepId];
        }

        const stepKey = `${topicId}:${stepId}`;
        return {
          ...prev,
          completedSteps: newCompletedSteps,
          currentStep: stepKey,
        };
      });

      console.log('[Onboarding] Step completed:', topicId, stepId);

      // Persist to backend or localStorage
      try {
        const stepKey = `${topicId}:${stepId}`;
        const newCompletedSteps = { ...state.completedSteps };
        if (!newCompletedSteps[topicId]) {
          newCompletedSteps[topicId] = [];
        }
        if (!newCompletedSteps[topicId].includes(stepId)) {
          newCompletedSteps[topicId] = [...newCompletedSteps[topicId], stepId];
        }

        if (isAuthenticated && userId) {
          // Create abort controller for this save operation
          const abortController = new AbortController();
          pendingSaveRef.current = abortController;

          await updateOnboardingProgress(userId, newCompletedSteps, stepKey);

          // Clear pending ref if this operation completed successfully
          if (pendingSaveRef.current === abortController) {
            pendingSaveRef.current = null;
          }

          console.log('[Onboarding] Progress saved to backend');
        } else {
          // Save to localStorage for guest users
          saveLocalOnboardingData(state.isFirstTimeUser ? false : true, newCompletedSteps, stepKey);
          console.log('[Onboarding] Progress saved to localStorage');
        }
      } catch (error) {
        // Check if this was an aborted request
        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }

        console.error('[Onboarding] Error saving progress:', error);
        setState((prev) => ({
          ...prev,
          error: 'Failed to save tutorial progress',
        }));
      }
    },
    [isAuthenticated, userId, state.completedSteps, state.isFirstTimeUser]
  );

  /**
   * Mark the entire tutorial as complete
   */
  const completeTutorial = useCallback(async () => {
    console.log('[Onboarding] Completing tutorial, current state:', {
      isAuthenticated,
      userId,
      isFirstTimeUser: state.isFirstTimeUser,
    });

    // Optimistic update
    setState((prev) => ({
      ...prev,
      isFirstTimeUser: false,
      isTutorialActive: false,
      currentStep: null,
    }));

    console.log('[Onboarding] Tutorial completed - state updated');

    try {
      if (isAuthenticated && userId) {
        await completeOnboarding(userId);
        console.log('[Onboarding] Completion saved to backend');
      } else {
        // Save to localStorage for guest users - force completion
        console.log('[Onboarding] Saving completion to localStorage');
        localStorage.setItem(STORAGE_KEYS.HAS_COMPLETED_TUTORIAL, 'true');
        localStorage.removeItem(STORAGE_KEYS.TUTORIAL_PROGRESS);
        localStorage.removeItem(STORAGE_KEYS.LAST_TUTORIAL_STEP);
        console.log('[Onboarding] Completion saved to localStorage - forced');
      }
    } catch (error) {
      console.error('[Onboarding] Error saving completion:', error);
      setState((prev) => ({
        ...prev,
        error: 'Failed to save tutorial completion',
      }));
    }
  }, [isAuthenticated, userId, state.isFirstTimeUser, state.completedSteps, state.currentStep]);

  /**
   * Reset tutorial progress (for replay)
   */
  const resetTutorial = useCallback(async () => {
    // Cancel any pending save operation
    if (pendingSaveRef.current) {
      pendingSaveRef.current.abort();
      pendingSaveRef.current = null;
    }

    // Optimistic update
    setState((prev) => ({
      ...prev,
      isFirstTimeUser: true,
      currentStep: null,
      completedSteps: {},
      isTutorialActive: false,
      error: null,
    }));

    console.log('[Onboarding] Tutorial reset');

    try {
      if (isAuthenticated && userId) {
        // Reset in backend by updating with empty progress
        await updateOnboardingProgress(userId, {}, '');
        console.log('[Onboarding] Reset saved to backend');
      } else {
        // Clear localStorage for guest users
        saveLocalOnboardingData(false, null, null);
        console.log('[Onboarding] Reset saved to localStorage');
      }
    } catch (error) {
      console.error('[Onboarding] Error resetting tutorial:', error);
      setState((prev) => ({
        ...prev,
        error: 'Failed to reset tutorial',
      }));
    }
  }, [isAuthenticated, userId]);

  /**
   * Refresh onboarding state from backend
   * Useful for syncing across tabs or after reconnection
   */
  const refreshOnboarding = useCallback(async () => {
    if (!isAuthenticated || !userId) {
      return;
    }

    try {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      const data = await fetchOnboardingStatus(userId);

      setState((prev) => ({
        ...prev,
        isFirstTimeUser: !data.hasCompletedTutorial,
        currentStep: data.lastTutorialStep,
        completedSteps: data.tutorialProgress || {},
        isLoading: false,
        error: null,
      }));

      console.log('[Onboarding] Refreshed from backend');
    } catch (error) {
      console.error('[Onboarding] Error refreshing from backend:', error);
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: 'Failed to refresh onboarding data',
      }));
    }
  }, [isAuthenticated, userId]);

  const value: OnboardingContextValue = {
    ...state,
    startTutorial,
    stopTutorial,
    goToStep,
    completeStep,
    completeTutorial,
    resetTutorial,
    refreshOnboarding,
  };

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

/**
 * Hook to access onboarding context
 *
 * @throws Error if used outside of OnboardingProvider
 */
export function useOnboarding(): OnboardingContextValue {
  const context = useContext(OnboardingContext);
  if (context === undefined) {
    throw new Error('useOnboarding must be used within an OnboardingProvider');
  }
  return context;
}

export default OnboardingProvider;
