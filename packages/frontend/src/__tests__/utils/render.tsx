/**
 * Test Render Utilities
 *
 * Custom render function with providers for testing React components.
 */

import { type ReactElement, type ReactNode } from 'react';
import { render, type RenderOptions } from '@testing-library/react';
import { AuthProvider } from '@/lib/auth';

// Mock auth context for testing
interface MockAuthContextValue {
  user: { id: string; email: string } | null;
  session: null;
  isLoading: boolean;
  isConfigured: boolean;
  error: null;
  signUp: () => Promise<{ error: null }>;
  signIn: () => Promise<{ error: null }>;
  signOut: () => Promise<{ error: null }>;
  refreshSession: () => Promise<{ error: null }>;
  clearError: () => void;
}

const defaultMockAuth: MockAuthContextValue = {
  user: null,
  session: null,
  isLoading: false,
  isConfigured: true,
  error: null,
  signUp: async () => ({ error: null }),
  signIn: async () => ({ error: null }),
  signOut: async () => ({ error: null }),
  refreshSession: async () => ({ error: null }),
  clearError: () => {},
};

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  authState?: Partial<MockAuthContextValue>;
  initialRoute?: string;
}

/**
 * Wrapper component that provides all necessary context providers
 */
function AllProviders({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

/**
 * Custom render function that wraps components with necessary providers
 */
function customRender(ui: ReactElement, options: CustomRenderOptions = {}) {
  const { authState, initialRoute = '/', ...renderOptions } = options;

  // Create wrapper with auth state if provided
  const Wrapper = ({ children }: { children: ReactNode }) => {
    return <AllProviders>{children}</AllProviders>;
  };

  return render(ui, { wrapper: Wrapper, ...renderOptions });
}

// Re-export everything from testing-library
export * from '@testing-library/react';
export { customRender as render };
export { defaultMockAuth };
