import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import { partnerProspectStatusChanges } from '@endzone/database/schema/partnerProspectStatusChanges';
import type { Database } from '@endzone/database/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { receiveProspectRound } from './receiveProspectRound';

import { importProspects } from '@admin/server/actions/importProspects';
import { adminForTest } from '@admin/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000b601';
const PLAYER = '7a1c2b3a-0000-4000-8000-00000000b602';
const TOKEN = 'prospects-test-token';

function account(handle: string, ref: string) {
  return {
    handle: `@${handle}`,
    name: `Perfil ${handle}`,
    kind: 'podcast',
    followers: 3000,
    followersVerified: true,
    engagement: '20',
    lastPost: '2026-10-20',
    why: 'Draft',
    score: 4,
    band: '1k-10k',
    ref,
    review: false,
    notes: '',
    dm: 'Oi!',
    followUp: 'Oi de novo!',
  };
}

const round = (...prospects: unknown[]) => JSON.stringify({ round: '2026-10-26', prospects });

function post(body: string, authorization?: string) {
  return receiveProspectRound(
    new Request('https://redzoneboss.com/api/admin/prospects', {
      method: 'POST',
      body,
      headers: authorization === undefined ? {} : { authorization },
    })
  );
}

describe('a round of prospects', () => {
  let db: Database;

  const stored = () =>
    db
      .select({
        handle: partnerProspects.handle,
        source: partnerProspects.source,
        status: partnerProspects.status,
        round: partnerProspects.round,
        addedBy: partnerProspects.addedBy,
      })
      .from(partnerProspects)
      .orderBy(partnerProspects.handle);

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await adminForTest(db, ADMIN);
    await signUpForTest(db, PLAYER);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('pasted by an admin stores the new accounts as Novo, with the first status in their history', async () => {
    signInForTest(ADMIN);

    const result = await importProspects({
      text: round(account('um', 'link-um'), { handle: '@dois' }),
    });

    expect(result).toEqual({
      ok: true,
      data: {
        added: ['um'],
        existing: [],
        invalid: [{ handle: '@dois', reason: expect.any(String) }],
      },
    });
    expect(await stored()).toEqual([
      { handle: 'um', source: 'paste', status: 'new', round: '2026-10-26', addedBy: ADMIN },
    ]);
    expect(await db.select().from(partnerProspectStatusChanges)).toMatchObject([
      { status: 'new', source: 'admin', changedBy: ADMIN },
    ]);
  });

  it('pasted again leaves the stored account as it is and stores nothing twice', async () => {
    signInForTest(ADMIN);
    await importProspects({ text: round(account('um', 'link-um')) });

    const again = await importProspects({
      text: round({ ...account('um', 'link-um'), score: 1 }, account('tres', 'link-um')),
    });

    expect(again).toMatchObject({
      ok: true,
      data: { added: [], existing: ['um'], invalid: [{ handle: 'tres' }] },
    });
    expect(await stored()).toHaveLength(1);
    expect(await db.select().from(partnerProspectStatusChanges)).toHaveLength(1);
  });

  it('stores a handle once when two rounds with it arrive at the same time', async () => {
    signInForTest(ADMIN);
    const text = round(account('um', 'link-um'));

    const results = await Promise.all([importProspects({ text }), importProspects({ text })]);

    expect(results.map((result) => result.ok && result.data.added)).toEqual(
      expect.arrayContaining([['um'], []])
    );
    expect(await stored()).toHaveLength(1);
  });

  it('says why a paste is not a round, storing nothing', async () => {
    signInForTest(ADMIN);

    expect(await importProspects({ text: 'tabela | handle' })).toMatchObject({
      ok: false,
      error: 'invalid_input',
      message: expect.stringContaining('não é JSON'),
    });
    expect(await stored()).toEqual([]);
  });

  it('pasted by anyone else answers not found and stores nothing', async () => {
    signInForTest(PLAYER);

    expect(await importProspects({ text: round(account('um', 'link-um')) })).toEqual({
      ok: false,
      error: 'not_found',
    });
    expect(await stored()).toEqual([]);
  });

  it("posted by the bot with the token stores the accounts as the bot's", async () => {
    vi.stubEnv('PROSPECTS_API_TOKEN', TOKEN);

    const response = await post(round(account('um', 'link-um')), `Bearer ${TOKEN}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ added: ['um'], existing: [], invalid: [] });
    expect(await stored()).toEqual([
      { handle: 'um', source: 'bot', status: 'new', round: '2026-10-26', addedBy: null },
    ]);
    expect(await db.select().from(partnerProspectStatusChanges)).toMatchObject([
      { status: 'new', source: 'bot', changedBy: null },
    ]);
  });

  it.each([
    [undefined, 401],
    ['Bearer wrong-token', 401],
    [TOKEN, 401],
  ])(
    'posted with authorization %s answers %i and stores nothing',
    async (authorization, status) => {
      vi.stubEnv('PROSPECTS_API_TOKEN', TOKEN);

      expect((await post(round(account('um', 'link-um')), authorization)).status).toBe(status);
      expect(await stored()).toEqual([]);
    }
  );

  it('answers 503 while the server has no token, whatever the request holds', async () => {
    vi.stubEnv('PROSPECTS_API_TOKEN', '');

    expect((await post(round(account('um', 'link-um')), 'Bearer ')).status).toBe(503);
  });

  it('answers 400 to a body that is not a round, and 413 to one too large', async () => {
    vi.stubEnv('PROSPECTS_API_TOKEN', TOKEN);

    const notRound = await post('{"prospects":"nope"}', `Bearer ${TOKEN}`);
    expect(notRound.status).toBe(400);
    expect(await notRound.json()).toEqual({ error: 'not_a_round' });
    expect((await post('x'.repeat(256 * 1024 + 1), `Bearer ${TOKEN}`)).status).toBe(413);
    expect(await stored()).toEqual([]);
  });
});
