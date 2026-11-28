import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { answerSeasonCardImage } from './answerSeasonCardImage';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const CARD = 'k3Vx9_aB-0zQwErTyUiq2L';

function pngSize(bytes: Uint8Array): { width: number; height: number } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

describe("the season card's image", () => {
  let db: Database;

  beforeAll(async () => {
    db = await openServerTestDatabase();
    const player = await teamPlayerForTest(db);
    await db.execute(sql`
      insert into season_cards (id, user_id, career_id, season_id, username, year, wins, losses,
        ties, points_for, points_against, finish, city, ranking_position)
      values (${CARD}, ${player.userId}, ${player.career.id}, ${player.career.seasonId},
        'mestre_do_blitz', 2026, 12, 4, 1, 410, 320, 'champion', 'Orange County', 12)`);
  });

  it.each([
    ['square', 1080, 1080],
    ['story', 1080, 1920],
  ])('draws the %s card as a PNG the CDN keeps a few minutes', async (format, width, height) => {
    const response = await answerSeasonCardImage(CARD, format);
    const bytes = new Uint8Array(await response.arrayBuffer());

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/png');
    expect(response.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=300');
    expect(response.headers.get('x-robots-tag')).toBe('noindex');
    expect(pngSize(bytes)).toEqual({ width, height });
    expect(bytes.byteLength).toBeLessThan(1024 * 1024);
  });

  it.each([
    ['an unknown id', 'aaaaaaaaaaaaaaaaaaaaaa', 'square'],
    ['a malformed id', 'not-a-card', 'square'],
    ['an unknown format', CARD, 'wide'],
  ])('answers an empty, uncached 404 for %s', async (_label, cardId, format) => {
    const response = await answerSeasonCardImage(cardId, format);

    expect(response.status).toBe(404);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.text()).toBe('');
  });
});
