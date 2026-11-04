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

import { useAuth } from './auth';

import { resetTutorial as resetTutorialProgress } from '@game/server/actions/me/resetTutorial';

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
  /** Reset tutorial progress (for replay) */
  resetTutorial: () => Promise<void>;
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
  startTutorial: () => {},
  stopTutorial: () => {},
  goToStep: () => {},
  resetTutorial: async () => {},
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
 * LocalStorage keys for guest user data
 */
const STORAGE_KEYS = {
  HAS_COMPLETED_TUTORIAL: 'onboarding_completed',
  TUTORIAL_PROGRESS: 'onboarding_progress',
  LAST_TUTORIAL_STEP: 'onboarding_last_step',
} as const;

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
    if (lastStep != null) {
      localStorage.setItem(STORAGE_KEYS.LAST_TUTORIAL_STEP, lastStep);
    } else {
      localStorage.removeItem(STORAGE_KEYS.LAST_TUTORIAL_STEP);
    }
  } catch (error) {
    console.warn('[Onboarding] Error saving to localStorage:', error);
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

  // Track pending save operations for optimistic updates
  const pendingSaveRef = useRef<AbortController | null>(null);

  // Determine if user is authenticated
  const isAuthenticated = isConfigured && !!user;
  const userId = user?.id ?? null;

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
      if (isAuthenticated && userId != null) {
        const result = await resetTutorialProgress();
        if (!result.ok) {
          throw new Error(`Resetting the tutorial failed: ${result.error}`);
        }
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

  const value: OnboardingContextValue = {
    ...state,
    startTutorial,
    stopTutorial,
    goToStep,
    resetTutorial,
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
