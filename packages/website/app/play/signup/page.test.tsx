import { Blob as NodeBlob } from 'node:buffer';

import { featureFlags } from '@endzone/database/schema/featureFlags';
import { eq } from 'drizzle-orm';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import SignupPage from './page';

import type { OAuthProvider } from '@game/lib/oauth/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  connection: () => Promise.resolve(),
}));
vi.mock(
  '@game/server/db/database',
  async () => (await import('@game/server/testing/serverTestDatabase')).serverTestDatabaseModule
);
let connected: OAuthProvider[] = [];
vi.mock('@game/server/auth/readConnectedProviders', () => ({
  readConnectedProviders: () => Promise.resolve(connected),
}));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('@game/lib/auth', () => ({
  useAuth: () => ({
    signIn: vi.fn(),
    signUp: vi.fn(),
    clearError: vi.fn(),
    isLoading: false,
    isConfigured: true,
    error: null,
    user: null,
  }),
}));

// The page streams its screen from an async server component inside Suspense; this renders it
// as the server would, with the flags read from the test database.
async function renderPage(): Promise<string> {
  const suspense = SignupPage() as ReactElement<{ children: ReactElement }>;
  const child = suspense.props.children;
  const screenWithProviders = await (child.type as () => Promise<ReactElement>)();
  return renderToStaticMarkup(screenWithProviders);
}

// The test database loads its migrated template through Blob.arrayBuffer, which jsdom's Blob lacks.
const domBlob = globalThis.Blob;
beforeAll(() => {
  globalThis.Blob = NodeBlob as unknown as typeof Blob;
});
afterAll(() => {
  globalThis.Blob = domBlob;
});

beforeEach(() => {
  connected = ['google', 'apple', 'discord'];
});

describe('the signup page follows the provider flags', () => {
  it('shows no provider button and no divider while every flag is off', async () => {
    await openServerTestDatabase({ seed: false });

    const html = await renderPage();

    expect(html).toContain('data-testid="signup-email"');
    expect(html).not.toContain('data-testid="oauth-');
    expect(html).not.toMatch(/>ou</);
  }, 30_000);

  it('shows the Google button once its flag is on and Google is connected', async () => {
    const db = await openServerTestDatabase({ seed: false });
    await db.update(featureFlags).set({ enabled: true }).where(eq(featureFlags.key, 'auth_google'));

    const html = await renderPage();

    expect(html).toContain('data-testid="oauth-google"');
    expect(html).toContain('Continuar com Google');
    expect(html).toMatch(/>ou</);
    expect(html).not.toContain('data-testid="oauth-apple"');
  }, 30_000);

  it('shows none when the flag is on but Google is not connected', async () => {
    connected = ['apple', 'discord'];
    const db = await openServerTestDatabase({ seed: false });
    await db.update(featureFlags).set({ enabled: true }).where(eq(featureFlags.key, 'auth_google'));

    const html = await renderPage();

    expect(html).not.toContain('data-testid="oauth-');
  }, 30_000);
});
