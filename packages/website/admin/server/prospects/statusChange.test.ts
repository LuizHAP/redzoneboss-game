import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import { partnerProspectStatusChanges } from '@endzone/database/schema/partnerProspectStatusChanges';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { receiveStatusChange } from './receiveStatusChange';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

const TOKEN = 'prospects-test-token';
const BEARER = `Bearer ${TOKEN}`;

function post(body: unknown, authorization: string | null = BEARER) {
  return receiveStatusChange(
    new Request('https://redzoneboss.com/api/admin/prospects/status', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
      headers: authorization === null ? {} : { authorization },
    })
  );
}

describe("the bot's status change", () => {
  let db: Database;

  const prospect = async () =>
    (
      await db
        .select({ status: partnerProspects.status, statusAt: partnerProspects.statusAt })
        .from(partnerProspects)
        .where(eq(partnerProspects.handle, 'bearssofrencia'))
    )[0]!;
  const changes = () =>
    db
      .select({
        status: partnerProspectStatusChanges.status,
        source: partnerProspectStatusChanges.source,
        changedBy: partnerProspectStatusChanges.changedBy,
        note: partnerProspectStatusChanges.note,
      })
      .from(partnerProspectStatusChanges);

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    vi.stubEnv('PROSPECTS_API_TOKEN', TOKEN);
    await db.insert(partnerProspects).values({
      handle: 'bearssofrencia',
      name: 'Bears Sofrência',
      kind: 'fan_page',
      score: 4,
      band: '10k-50k',
      source: 'bot',
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('moves the prospect to the new status, recording the change as the bot', async () => {
    const response = await post({ handle: '@BearsSofrencia', status: 'dm_sent' });

    const { status, statusAt } = await prospect();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      changed: true,
      handle: 'bearssofrencia',
      status: 'dm_sent',
      statusAt: statusAt.toISOString(),
    });
    expect(status).toBe('dm_sent');
    expect(await changes()).toEqual([
      { status: 'dm_sent', source: 'bot', changedBy: null, note: null },
    ]);
  });

  it('changes nothing when the prospect already has the status, however many times it is sent', async () => {
    await post({ handle: 'bearssofrencia', status: 'dm_sent' });
    const before = await prospect();

    const again = await Promise.all([
      post({ handle: 'bearssofrencia', status: 'dm_sent', note: 'de novo' }),
      post({ handle: 'bearssofrencia', status: 'dm_sent' }),
    ]);

    for (const response of again) {
      expect(await response.json()).toMatchObject({ changed: false, status: 'dm_sent' });
    }
    expect(await prospect()).toEqual(before);
    expect(await changes()).toHaveLength(1);
  });

  it('records one change when the same new status arrives twice at once', async () => {
    const both = await Promise.all([
      post({ handle: 'bearssofrencia', status: 'replied' }),
      post({ handle: 'bearssofrencia', status: 'replied' }),
    ]);

    const answers = await Promise.all(both.map((response) => response.json()));
    expect(answers.map((body) => body.changed).sort()).toEqual([false, true]);
    expect(await changes()).toHaveLength(1);
  });

  it('keeps the note with the change it came with', async () => {
    await post({
      handle: 'bearssofrencia',
      status: 'replied',
      note: ' e-mail para o invite: bears@example.com ',
    });

    expect(await changes()).toEqual([
      {
        status: 'replied',
        source: 'bot',
        changedBy: null,
        note: 'e-mail para o invite: bears@example.com',
      },
    ]);
  });

  describe('refuses, changing nothing,', () => {
    async function expectRefused(response: Response, status: number, body: unknown) {
      expect(response.status).toBe(status);
      expect(await response.json()).toEqual(body);
      expect((await prospect()).status).toBe('new');
      expect(await changes()).toEqual([]);
    }

    it('when the server has no token', async () => {
      vi.stubEnv('PROSPECTS_API_TOKEN', '');
      await expectRefused(await post({ handle: 'bearssofrencia', status: 'dm_sent' }), 503, {
        error: 'not_configured',
      });
    });

    it('without the token or with another', async () => {
      const valid = { handle: 'bearssofrencia', status: 'dm_sent' };
      await expectRefused(await post(valid, null), 401, { error: 'unauthorized' });
      await expectRefused(await post(valid, 'Bearer guess'), 401, { error: 'unauthorized' });
      await expectRefused(await post(valid, TOKEN), 401, { error: 'unauthorized' });
    });

    it('a body over 4 KB', async () => {
      const note = 'x'.repeat(5000);
      await expectRefused(await post({ handle: 'bearssofrencia', status: 'dm_sent', note }), 413, {
        error: 'too_large',
      });
    });

    it('a body that is not a JSON object', async () => {
      await expectRefused(await post('dm_sent'), 400, { error: 'invalid', field: 'body' });
      await expectRefused(await post('["bearssofrencia"]'), 400, {
        error: 'invalid',
        field: 'body',
      });
    });

    it('naming the field that breaks its rule', async () => {
      await expectRefused(await post({ handle: 'bears sofrencia', status: 'dm_sent' }), 400, {
        error: 'invalid',
        field: 'handle',
      });
      await expectRefused(await post({ handle: 'bearssofrencia', status: 'done' }), 400, {
        error: 'invalid',
        field: 'status',
      });
      await expectRefused(
        await post({ handle: 'bearssofrencia', status: 'replied', note: 'x'.repeat(501) }),
        400,
        { error: 'invalid', field: 'note' }
      );
    });

    it('a handle that is no prospect, saying nothing about the others', async () => {
      await expectRefused(await post({ handle: 'ninguem', status: 'dm_sent' }), 404, {
        error: 'not_found',
      });
    });
  });
});
