import { beforeEach, describe, expect, it, vi } from 'vitest';

import { forgetLeagueIdentity, readLeagueIdentity } from './readLeagueIdentity';
import { REAL_LEAGUE_IDENTITY } from './realLeagueIdentity';

const maybeSingle = vi.fn();
const eq = vi.fn(() => ({ maybeSingle }));
const select = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ select }));
const createApiClient = vi.fn(() => ({ from }));

vi.mock('@/lib/supabase/api', () => ({
  createApiClient: () => createApiClient(),
}));

const DEMO_ROW = {
  league_name: 'Redzone League',
  league_short_name: 'RZL',
  afc_name: 'Red',
  nfc_name: 'Blue',
  afc_full_name: 'Red Conference',
  nfc_full_name: 'Blue Conference',
  final_game_name: 'Boss Bowl',
};

describe('readLeagueIdentity', () => {
  beforeEach(() => {
    forgetLeagueIdentity();
    maybeSingle.mockReset();
    createApiClient.mockClear();
    from.mockClear();
  });

  it('maps the row to the names the game shows', async () => {
    maybeSingle.mockResolvedValue({ data: DEMO_ROW, error: null });

    await expect(readLeagueIdentity()).resolves.toEqual({
      leagueName: 'Redzone League',
      leagueShortName: 'RZL',
      conferenceNames: { AFC: 'Red', NFC: 'Blue' },
      conferenceFullNames: { AFC: 'Red Conference', NFC: 'Blue Conference' },
      finalGameName: 'Boss Bowl',
    });
    expect(from).toHaveBeenCalledWith('league_identity');
    expect(eq).toHaveBeenCalledWith('id', 'default');
  });

  it('gives the real league when the row cannot be read', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: new Error('network') });

    await expect(readLeagueIdentity()).resolves.toEqual(REAL_LEAGUE_IDENTITY);
  });

  it('gives the real league when the row is missing', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });

    await expect(readLeagueIdentity()).resolves.toEqual(REAL_LEAGUE_IDENTITY);
  });

  it('gives the real league without Supabase configured', async () => {
    createApiClient.mockImplementationOnce(() => {
      throw new Error('Missing Supabase environment variables');
    });

    await expect(readLeagueIdentity()).resolves.toEqual(REAL_LEAGUE_IDENTITY);
  });

  it('keeps the answer for 15 seconds, then reads the row again', async () => {
    maybeSingle.mockResolvedValue({ data: DEMO_ROW, error: null });
    await readLeagueIdentity(1_000);
    maybeSingle.mockResolvedValue({ data: null, error: null });

    await expect(readLeagueIdentity(15_999)).resolves.toMatchObject({
      leagueName: 'Redzone League',
    });
    await expect(readLeagueIdentity(16_000)).resolves.toEqual(REAL_LEAGUE_IDENTITY);
    expect(maybeSingle).toHaveBeenCalledTimes(2);
  });
});
