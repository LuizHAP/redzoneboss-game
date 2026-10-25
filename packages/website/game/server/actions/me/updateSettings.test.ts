import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { updateSettings } from './updateSettings';

import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest } from '@game/server/testing/testSession';
import {
  PLAYER_A,
  PLAYER_B,
  rowsOf,
  twoPlayersForTest,
} from '@game/server/testing/twoPlayersForTest';

describe("saving the player's settings", () => {
  let db: Database;

  beforeEach(async () => {
    ({ db } = await twoPlayersForTest());
  });

  it("creates then changes the signed-in player's settings, whatever player the request names", async () => {
    signInForTest(PLAYER_A);
    const before = await rowsOf(db, PLAYER_B);

    const first = await updateSettings({ theme: 'light', userId: PLAYER_B } as never);
    const second = await updateSettings({ gameSpeed: 'fast' });

    expect(first).toMatchObject({ ok: true, data: { theme: 'light', gameSpeed: 'normal' } });
    expect(second).toMatchObject({ ok: true, data: { theme: 'light', gameSpeed: 'fast' } });
    expect((await rowsOf(db, PLAYER_A)).settings).toMatchObject({
      userId: PLAYER_A,
      theme: 'light',
      gameSpeed: 'fast',
    });
    expect(await rowsOf(db, PLAYER_B)).toEqual(before);
    expect(
      serverEventsForTest('settings_changed').map(({ event, properties }) => ({
        event,
        properties,
      }))
    ).toEqual([
      { event: 'settings_changed', properties: { settings: ['theme'] } },
      { event: 'settings_changed', properties: { settings: ['gameSpeed'] } },
    ]);
  });

  it('refuses a theme the game does not have', async () => {
    signInForTest(PLAYER_A);

    expect(await updateSettings({ theme: 'neon' as never })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
    expect((await rowsOf(db, PLAYER_A)).settings).toBeNull();
    expect(serverEventsForTest('settings_changed')).toEqual([]);
  });

  it('refuses without a session and changes nothing', async () => {
    expect(await updateSettings({ theme: 'light' })).toEqual({
      ok: false,
      error: 'not_signed_in',
    });
    expect((await rowsOf(db, PLAYER_A)).settings).toBeNull();
  });
});
