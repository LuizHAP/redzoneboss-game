import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { previewInvite } from './previewInvite';
import { accountForTest } from '../../testing/accountForTest';
import { groupForTest } from '../../testing/groupForTest';
import { leagueForTest } from '../../testing/leagueForTest';

const OWNER = '6b2c0000-0000-4000-8000-0000000000d1';
const VISITOR = '6b2c0000-0000-4000-8000-0000000000d2';

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, OWNER);
  await accountForTest(db, VISITOR);
});

describe('previewInvite for leagues', () => {
  it('flags the preview of a league group and not of a plain one', async () => {
    const league = await leagueForTest(db, { ownerId: OWNER, name: 'A liga' });
    const plain = await groupForTest(db, { ownerId: OWNER, name: 'Um grupo' });

    expect(await previewInvite(db, { userId: VISITOR, code: league.code })).toMatchObject({
      status: 'ready',
      preview: { name: 'A liga', league: true },
    });
    const plainPreview = await previewInvite(db, { userId: VISITOR, code: plain.code });
    expect(plainPreview).toMatchObject({ status: 'ready' });
    expect(plainPreview).not.toHaveProperty('preview.league');
  });
});
