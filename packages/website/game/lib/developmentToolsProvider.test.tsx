import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  DevelopmentToolsProvider,
  useAdminTools,
  useDevelopmentToolsEnabled,
} from './developmentToolsProvider';

function wrapperFor(isAdmin: boolean) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <DevelopmentToolsProvider isAdmin={isAdmin} username="coach">
        {children}
      </DevelopmentToolsProvider>
    );
  };
}

describe('the admin tools provider', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('gives the admin flag and the username', () => {
    const { result } = renderHook(() => useAdminTools(), { wrapper: wrapperFor(true) });
    expect(result.current).toEqual({ isAdmin: true, username: 'coach' });
  });

  it('turns the shared-league tools on for an admin in development only', () => {
    const admin = renderHook(() => useDevelopmentToolsEnabled(), { wrapper: wrapperFor(true) });
    expect(admin.result.current).toBe(true);
    const player = renderHook(() => useDevelopmentToolsEnabled(), { wrapper: wrapperFor(false) });
    expect(player.result.current).toBe(false);
    vi.stubEnv('NODE_ENV', 'production');
    const production = renderHook(() => useDevelopmentToolsEnabled(), {
      wrapper: wrapperFor(true),
    });
    expect(production.result.current).toBe(false);
  });
});
