import { featureFlags } from '@endzone/database/schema/featureFlags';
import { inArray } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readOAuthProviders } from './readOAuthProviders';

import type { OAuthProvider } from '@game/lib/oauth/types';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  connection: () => Promise.resolve(),
}));

let connected: OAuthProvider[] = [];
vi.mock('./readConnectedProviders', () => ({
  readConnectedProviders: () => Promise.resolve(connected),
}));

beforeEach(() => {
  connected = ['google', 'apple', 'discord'];
});

describe('the sign-in providers whose button shows', () => {
  it('shows none while every provider flag is off, as the migrations leave them', async () => {
    await openServerTestDatabase({ seed: false });

    expect(await readOAuthProviders()).toEqual([]);
  });

  it('shows the providers switched on and connected, in the buttons order', async () => {
    const db = await openServerTestDatabase({ seed: false });
    await db
      .update(featureFlags)
      .set({ enabled: true })
      .where(inArray(featureFlags.key, ['auth_discord', 'auth_google']));

    expect(await readOAuthProviders()).toEqual(['google', 'discord']);
  });

  it('hides a provider switched on but not connected in Supabase', async () => {
    const db = await openServerTestDatabase({ seed: false });
    await db
      .update(featureFlags)
      .set({ enabled: true })
      .where(inArray(featureFlags.key, ['auth_google', 'auth_apple']));
    connected = ['google'];

    expect(await readOAuthProviders()).toEqual(['google']);
  });
});
