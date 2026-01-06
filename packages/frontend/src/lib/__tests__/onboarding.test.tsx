/**
 * Onboarding Context and Provider Tests
 *
 * Unit tests for the OnboardingProvider, useOnboarding hook, and related functionality
 * including state management, API integration, and localStorage fallback.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, renderHook, act } from '@testing-library/react';
import { OnboardingProvider, useOnboarding, type TutorialProgress } from '../onboarding';
import type { ReactNode } from 'react';

// Mock the auth hook
vi.mock('@/lib/auth', () => ({
  useAuth: vi.fn(),
}));

// Mock the env module
vi.mock('@/lib/env', () => ({
  env: {
    apiUrl: 'http://localhost:3000',
  },
}));

import { useAuth } from '@/lib/auth';
import type { Mock } from 'vitest';

// Helper to create a wrapper with OnboardingProvider
const createWrapper = () => {
  return ({ children }: { children: ReactNode }) => (
    <OnboardingProvider>{children}</OnboardingProvider>
  );
};

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('OnboardingProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.clear();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('initialization', () => {
    it('should provide default context values while loading', () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: true,
        isConfigured: true,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.isFirstTimeUser).toBe(true);
      expect(result.current.isTutorialActive).toBe(false);
      expect(result.current.currentStep).toBe(null);
      expect(result.current.completedSteps).toEqual({});
    });

    it('should load data from localStorage for guest users', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      localStorageMock.setItem('onboarding_completed', 'false');
      localStorageMock.setItem(
        'onboarding_progress',
        JSON.stringify({ 'franchise-selection': ['franchise-welcome'] })
      );
      localStorageMock.setItem('onboarding_last_step', 'franchise-selection:franchise-welcome');

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isFirstTimeUser).toBe(true);
      expect(result.current.currentStep).toBe('franchise-selection:franchise-welcome');
      expect(result.current.completedSteps).toEqual({
        'franchise-selection': ['franchise-welcome'],
      });
      expect(result.current.isAuthenticated).toBe(false);
    });

    it('should fetch data from backend for authenticated users', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      const mockResponse = {
        success: true,
        data: {
          hasCompletedTutorial: false,
          tutorialProgress: { 'roster-management': ['roster-overview'] },
          lastTutorialStep: 'roster-management:roster-overview',
        },
      };

      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(global.fetch).toHaveBeenCalledWith('http://localhost:3000/users/user123/onboarding');
      expect(result.current.isFirstTimeUser).toBe(true);
      expect(result.current.currentStep).toBe('roster-management:roster-overview');
      expect(result.current.completedSteps).toEqual({
        'roster-management': ['roster-overview'],
      });
      expect(result.current.isAuthenticated).toBe(true);
    });

    it('should handle fetch errors gracefully', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      (global.fetch as Mock).mockRejectedValueOnce(new Error('Network error'));

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBe('Failed to load onboarding data');
    });

    it('should handle 404 responses as first-time users', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      (global.fetch as Mock).mockResolvedValueOnce({
        ok: false,
        status: 404,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isFirstTimeUser).toBe(true);
      expect(result.current.completedSteps).toEqual({});
      expect(result.current.currentStep).toBe(null);
    });

    it('should handle malformed localStorage data', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      localStorageMock.setItem('onboarding_progress', 'invalid-json');

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.completedSteps).toEqual({});
    });
  });

  describe('startTutorial', () => {
    it('should start tutorial with default topic and step', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      act(() => {
        result.current.startTutorial();
      });

      expect(result.current.isTutorialActive).toBe(true);
      expect(result.current.currentStep).toBe('franchise-selection:franchise-welcome');
    });

    it('should start tutorial with custom topic and step', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      act(() => {
        result.current.startTutorial('roster-management', 'roster-overview');
      });

      expect(result.current.isTutorialActive).toBe(true);
      expect(result.current.currentStep).toBe('roster-management:roster-overview');
    });
  });

  describe('stopTutorial', () => {
    it('should stop active tutorial', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      act(() => {
        result.current.startTutorial();
      });

      expect(result.current.isTutorialActive).toBe(true);

      act(() => {
        result.current.stopTutorial();
      });

      expect(result.current.isTutorialActive).toBe(false);
    });
  });

  describe('goToStep', () => {
    it('should navigate to specific step', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      act(() => {
        result.current.goToStep('game-simulation', 'game-schedule');
      });

      expect(result.current.currentStep).toBe('game-simulation:game-schedule');
      expect(result.current.isTutorialActive).toBe(true);
    });

    it('should activate tutorial when navigating to step', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isTutorialActive).toBe(false);

      act(() => {
        result.current.goToStep('season-progression', 'season-overview');
      });

      expect(result.current.isTutorialActive).toBe(true);
    });
  });

  describe('completeStep', () => {
    it('should mark step as completed for guest users', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.completeStep('franchise-selection', 'franchise-welcome');
      });

      expect(result.current.completedSteps['franchise-selection']).toContain('franchise-welcome');
      expect(result.current.currentStep).toBe('franchise-selection:franchise-welcome');

      // Verify saved to localStorage
      const stored = localStorageMock.getItem('onboarding_progress');
      expect(stored).toBeTruthy();
      const parsed = JSON.parse(stored!);
      expect(parsed['franchise-selection']).toContain('franchise-welcome');
    });

    it('should mark step as completed for authenticated users', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      // Initial fetch
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            hasCompletedTutorial: false,
            tutorialProgress: {},
            lastTutorialStep: null,
          },
        }),
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Mock PUT request for progress update
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });

      await act(async () => {
        await result.current.completeStep('roster-management', 'roster-overview');
      });

      expect(result.current.completedSteps['roster-management']).toContain('roster-overview');

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          'http://localhost:3000/users/user123/onboarding',
          expect.objectContaining({
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: expect.stringContaining('roster-overview'),
          })
        );
      });
    });

    it('should not duplicate completed steps', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Complete same step twice
      await act(async () => {
        await result.current.completeStep('franchise-selection', 'franchise-welcome');
      });

      await act(async () => {
        await result.current.completeStep('franchise-selection', 'franchise-welcome');
      });

      const completedSteps = result.current.completedSteps['franchise-selection'];
      expect(completedSteps.filter((s) => s === 'franchise-welcome')).toHaveLength(1);
    });

    it('should handle API errors gracefully', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      // Initial fetch
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            hasCompletedTutorial: false,
            tutorialProgress: {},
            lastTutorialStep: null,
          },
        }),
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Mock failed PUT request
      (global.fetch as Mock).mockRejectedValueOnce(new Error('Network error'));

      await act(async () => {
        await result.current.completeStep('roster-management', 'roster-overview');
      });

      // Step should still be marked complete optimistically
      expect(result.current.completedSteps['roster-management']).toContain('roster-overview');
      // But error should be set
      expect(result.current.error).toBe('Failed to save tutorial progress');
    });

    it('should create topic array if it does not exist', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      await act(async () => {
        await result.current.completeStep('new-topic', 'new-step');
      });

      expect(result.current.completedSteps['new-topic']).toBeDefined();
      expect(result.current.completedSteps['new-topic']).toContain('new-step');
    });
  });

  describe('completeTutorial', () => {
    it('should mark tutorial as complete for guest users', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isFirstTimeUser).toBe(true);

      await act(async () => {
        await result.current.completeTutorial();
      });

      expect(result.current.isFirstTimeUser).toBe(false);
      expect(result.current.isTutorialActive).toBe(false);

      // Verify saved to localStorage
      expect(localStorageMock.getItem('onboarding_completed')).toBe('true');
    });

    it('should mark tutorial as complete for authenticated users', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      // Initial fetch
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            hasCompletedTutorial: false,
            tutorialProgress: {},
            lastTutorialStep: null,
          },
        }),
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Mock POST request for completion
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });

      await act(async () => {
        await result.current.completeTutorial();
      });

      expect(result.current.isFirstTimeUser).toBe(false);
      expect(result.current.isTutorialActive).toBe(false);

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          'http://localhost:3000/users/user123/onboarding/complete',
          expect.objectContaining({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
          })
        );
      });
    });

    it('should handle API errors when completing tutorial', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      // Initial fetch
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            hasCompletedTutorial: false,
            tutorialProgress: {},
            lastTutorialStep: null,
          },
        }),
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Mock failed POST request
      (global.fetch as Mock).mockRejectedValueOnce(new Error('Network error'));

      await act(async () => {
        await result.current.completeTutorial();
      });

      // Tutorial should still be marked complete optimistically
      expect(result.current.isFirstTimeUser).toBe(false);
      // But error should be set
      expect(result.current.error).toBe('Failed to save tutorial completion');
    });
  });

  describe('resetTutorial', () => {
    it('should reset tutorial progress for guest users', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      // Set some initial data in localStorage
      localStorageMock.setItem('onboarding_completed', 'true');
      localStorageMock.setItem(
        'onboarding_progress',
        JSON.stringify({ 'franchise-selection': ['franchise-welcome'] })
      );
      localStorageMock.setItem('onboarding_last_step', 'franchise-selection:franchise-welcome');

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isFirstTimeUser).toBe(false);

      await act(async () => {
        await result.current.resetTutorial();
      });

      expect(result.current.isFirstTimeUser).toBe(true);
      expect(result.current.currentStep).toBe(null);
      expect(result.current.completedSteps).toEqual({});
      expect(result.current.isTutorialActive).toBe(false);

      // Verify cleared from localStorage
      expect(localStorageMock.getItem('onboarding_completed')).toBe('false');
      expect(localStorageMock.getItem('onboarding_progress')).toBe(null);
      expect(localStorageMock.getItem('onboarding_last_step')).toBe(null);
    });

    it('should reset tutorial progress for authenticated users', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      // Initial fetch with completed tutorial
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            hasCompletedTutorial: true,
            tutorialProgress: { 'franchise-selection': ['franchise-welcome'] },
            lastTutorialStep: 'franchise-selection:franchise-welcome',
          },
        }),
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isFirstTimeUser).toBe(false);

      // Mock PUT request for reset
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      });

      await act(async () => {
        await result.current.resetTutorial();
      });

      expect(result.current.isFirstTimeUser).toBe(true);
      expect(result.current.currentStep).toBe(null);
      expect(result.current.completedSteps).toEqual({});

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith(
          'http://localhost:3000/users/user123/onboarding',
          expect.objectContaining({
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              tutorialProgress: {},
              lastTutorialStep: '',
            }),
          })
        );
      });
    });

    it('should handle API errors when resetting tutorial', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      // Initial fetch
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            hasCompletedTutorial: true,
            tutorialProgress: {},
            lastTutorialStep: null,
          },
        }),
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Mock failed PUT request
      (global.fetch as Mock).mockRejectedValueOnce(new Error('Network error'));

      await act(async () => {
        await result.current.resetTutorial();
      });

      // Tutorial should still be reset optimistically
      expect(result.current.isFirstTimeUser).toBe(true);
      expect(result.current.completedSteps).toEqual({});
      // But error should be set
      expect(result.current.error).toBe('Failed to reset tutorial');
    });
  });

  describe('refreshOnboarding', () => {
    it('should refresh onboarding state from backend', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      // Initial fetch
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            hasCompletedTutorial: false,
            tutorialProgress: {},
            lastTutorialStep: null,
          },
        }),
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Mock refresh fetch with updated data
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            hasCompletedTutorial: true,
            tutorialProgress: { 'franchise-selection': ['franchise-welcome'] },
            lastTutorialStep: 'franchise-selection:franchise-welcome',
          },
        }),
      });

      await act(async () => {
        await result.current.refreshOnboarding();
      });

      expect(result.current.isFirstTimeUser).toBe(false);
      expect(result.current.completedSteps).toEqual({
        'franchise-selection': ['franchise-welcome'],
      });
      expect(result.current.currentStep).toBe('franchise-selection:franchise-welcome');
    });

    it('should not refresh for guest users', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const fetchCallCount = (global.fetch as Mock).mock.calls.length;

      await act(async () => {
        await result.current.refreshOnboarding();
      });

      // Should not make additional fetch calls for guest users
      expect((global.fetch as Mock).mock.calls.length).toBe(fetchCallCount);
    });

    it('should handle refresh errors gracefully', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      // Initial fetch
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            hasCompletedTutorial: false,
            tutorialProgress: {},
            lastTutorialStep: null,
          },
        }),
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Mock failed refresh
      (global.fetch as Mock).mockRejectedValueOnce(new Error('Network error'));

      await act(async () => {
        await result.current.refreshOnboarding();
      });

      expect(result.current.error).toBe('Failed to refresh onboarding data');
    });
  });

  describe('useOnboarding hook', () => {
    it('should throw error when used outside provider', () => {
      // Mock console.error to suppress error output in test
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => {
        renderHook(() => useOnboarding());
      }).toThrow('useOnboarding must be used within an OnboardingProvider');

      consoleSpy.mockRestore();
    });

    it('should return context value when used inside provider', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current).toHaveProperty('isFirstTimeUser');
      expect(result.current).toHaveProperty('currentStep');
      expect(result.current).toHaveProperty('completedSteps');
      expect(result.current).toHaveProperty('isTutorialActive');
      expect(result.current).toHaveProperty('startTutorial');
      expect(result.current).toHaveProperty('stopTutorial');
      expect(result.current).toHaveProperty('goToStep');
      expect(result.current).toHaveProperty('completeStep');
      expect(result.current).toHaveProperty('completeTutorial');
      expect(result.current).toHaveProperty('resetTutorial');
      expect(result.current).toHaveProperty('refreshOnboarding');
    });
  });

  describe('authentication state changes', () => {
    it('should reload data when user logs in', async () => {
      const { rerender } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      // Start as guest
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      await waitFor(() => {
        const { result } = renderHook(() => useOnboarding(), {
          wrapper: createWrapper(),
        });
        expect(result.current.isAuthenticated).toBe(false);
      });

      // Mock user login
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            hasCompletedTutorial: false,
            tutorialProgress: {},
            lastTutorialStep: null,
          },
        }),
      });

      // Trigger re-render to simulate auth state change
      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isAuthenticated).toBe(true);
      });
    });

    it('should not reload data for same authenticated user', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      // Initial fetch
      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            hasCompletedTutorial: false,
            tutorialProgress: {},
            lastTutorialStep: null,
          },
        }),
      });

      const { result, rerender } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const fetchCallCount = (global.fetch as Mock).mock.calls.length;

      // Re-render with same user
      rerender();

      // Should not make additional fetch calls
      expect((global.fetch as Mock).mock.calls.length).toBe(fetchCallCount);
    });
  });

  describe('localStorage edge cases', () => {
    it('should handle localStorage errors gracefully', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      // Mock localStorage to throw errors
      const originalSetItem = localStorageMock.setItem;
      localStorageMock.setItem = vi.fn(() => {
        throw new Error('QuotaExceededError');
      });

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Should not throw when saving fails
      await act(async () => {
        await result.current.completeStep('franchise-selection', 'franchise-welcome');
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('[Onboarding] Error saving to localStorage'),
        expect.any(Error)
      );

      // Restore
      localStorageMock.setItem = originalSetItem;
      consoleSpy.mockRestore();
    });

    it('should handle localStorage getItem errors', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      // Mock localStorage getItem to throw
      const originalGetItem = localStorageMock.getItem;
      localStorageMock.getItem = vi.fn(() => {
        throw new Error('Storage error');
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Should fall back to default values
      expect(result.current.isFirstTimeUser).toBe(true);
      expect(result.current.completedSteps).toEqual({});

      // Restore
      localStorageMock.getItem = originalGetItem;
    });
  });

  describe('API response handling', () => {
    it('should handle response with missing data field', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      (global.fetch as Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          // No data field
        }),
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.isFirstTimeUser).toBe(true);
      expect(result.current.completedSteps).toEqual({});
    });

    it('should handle malformed API response', async () => {
      (useAuth as Mock).mockReturnValue({
        user: { id: 'user123' },
        isLoading: false,
        isConfigured: true,
      });

      (global.fetch as Mock).mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ error: { message: 'Internal server error' } }),
      });

      const { result } = renderHook(() => useOnboarding(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => {
        expect(result.current.error).toBe('Failed to load onboarding data');
      });
    });
  });

  describe('rendering with children', () => {
    it('should render children correctly', () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const TestComponent = () => {
        const { isFirstTimeUser } = useOnboarding();
        return <div>First time user: {String(isFirstTimeUser)}</div>;
      };

      render(
        <OnboardingProvider>
          <TestComponent />
        </OnboardingProvider>
      );

      expect(screen.getByText(/First time user:/)).toBeInTheDocument();
    });

    it('should allow multiple consumers', async () => {
      (useAuth as Mock).mockReturnValue({
        user: null,
        isLoading: false,
        isConfigured: false,
      });

      const Consumer1 = () => {
        const { isFirstTimeUser } = useOnboarding();
        return <div data-testid="consumer1">{String(isFirstTimeUser)}</div>;
      };

      const Consumer2 = () => {
        const { isTutorialActive } = useOnboarding();
        return <div data-testid="consumer2">{String(isTutorialActive)}</div>;
      };

      render(
        <OnboardingProvider>
          <Consumer1 />
          <Consumer2 />
        </OnboardingProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId('consumer1')).toHaveTextContent('true');
        expect(screen.getByTestId('consumer2')).toHaveTextContent('false');
      });
    });
  });
});
