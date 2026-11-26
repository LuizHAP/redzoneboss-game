import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import { partnerProspectStatusChanges } from '@endzone/database/schema/partnerProspectStatusChanges';
import type { Database } from '@endzone/database/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { receiveProspectRound } from './receiveProspectRound';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

const TOKEN = 'prospects-test-token';

const community = (overrides: Record<string, unknown> = {}) => ({
  channel: 'reddit',
  name: 'r/Football GM',
  kind: 'community',
  url: 'https://www.reddit.com/r/Football_GM/',
  language: 'en',
  why: 'Fãs de GM de futebol americano',
  score: 4,
  ...overrides,
});

const post = (...prospects: unknown[]) =>
  receiveProspectRound(
    new Request('https://redzoneboss.com/api/admin/prospects', {
      method: 'POST',
      body: JSON.stringify({ round: '2026-11-25', prospects }),
      headers: { authorization: `Bearer ${TOKEN}` },
    })
  );

describe('the bot route with prospects off X', () => {
  let db: Database;

  const stored = () =>
    db
      .select({
        handle: partnerProspects.handle,
        channel: partnerProspects.channel,
        urlKey: partnerProspects.urlKey,
        status: partnerProspects.status,
        band: partnerProspects.band,
      })
      .from(partnerProspects)
      .orderBy(partnerProspects.handle);

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    vi.stubEnv('PROSPECTS_API_TOKEN', TOKEN);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('stores them as new, never approved or contacted, with their link key', async () => {
    const response = await post(community({ status: 'approved' }));

    expect(await response.json()).toEqual({
      added: ['reddit-r-football-gm'],
      existing: [],
      invalid: [],
    });
    expect(await stored()).toEqual([
      {
        handle: 'reddit-r-football-gm',
        channel: 'reddit',
        urlKey: 'reddit.com/r/Football_GM',
        status: 'new',
        band: 'unknown',
      },
    ]);
    expect(await db.select().from(partnerProspectStatusChanges)).toMatchObject([
      { status: 'new', source: 'bot' },
    ]);
  });

  it('reports a second post of the same link as existing, and stores nothing twice', async () => {
    await post(community());

    const again = await post(
      community({ name: 'Outro nome', url: 'http://reddit.com/r/Football_GM?utm_source=x' }),
      community({ name: 'Rejeitado', url: 'sem link' })
    );

    expect(await again.json()).toEqual({
      added: [],
      existing: ['reddit-outro-nome'],
      invalid: [{ handle: 'Rejeitado', reason: 'Link inválido' }],
    });
    expect(await stored()).toHaveLength(1);
  });

  it('still takes an X account in the same round, unchanged', async () => {
    const response = await post(community(), {
      handle: '@exemplo_pod',
      name: 'Exemplo',
      kind: 'podcast',
      score: 5,
      band: '1k-10k',
    });

    expect(await response.json()).toMatchObject({ added: ['reddit-r-football-gm', 'exemplo_pod'] });
    expect((await stored()).map(({ channel }) => channel)).toEqual(['x', 'reddit']);
  });

  it('refuses an unknown channel and answers 401 without the token, storing nothing', async () => {
    const bad = await post(community({ channel: 'telegram' }));
    expect(await bad.json()).toMatchObject({ invalid: [{ reason: 'Canal desconhecido' }] });

    const noToken = await receiveProspectRound(
      new Request('https://redzoneboss.com/api/admin/prospects', {
        method: 'POST',
        body: JSON.stringify({ prospects: [community()] }),
      })
    );
    expect(noToken.status).toBe(401);
    expect(await stored()).toEqual([]);
  });
});
