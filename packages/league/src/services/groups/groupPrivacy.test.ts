import { users } from '@endzone/database/schema/users';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { RANKING_BOARDS } from '@endzone/shared/types/ranking';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { listPlayerGroups } from './listPlayerGroups';
import { loadGroupPage } from './loadGroupPage';
import { previewInvite } from './previewInvite';
import { coachForTest, groupForTest } from '../../testing/groupForTest';

const NOW = new Date('2026-11-11T12:00:00Z');
const THIS_WEEK = '2026-11-10T10:00:00.000Z';

const PRIVATE_VALUES = [
  'maria.privada@mail.test',
  'Maria Aparecida Privada',
  '+47 900 11 222',
  '1990-04-17',
  'https://cdn.test/avatars/maria-secret.png',
  'https://cdn.test/profile/maria-secret.jpg',
];

let db: Database;

beforeEach(async () => {
  db = await createTestDatabase();
});

async function arrange() {
  const owner = await coachForTest(db, 'team-gb', { points: 10, recordedAt: THIS_WEEK });
  const member = await coachForTest(db, 'team-kc', { points: 20, recordedAt: THIS_WEEK });
  await db
    .update(users)
    .set({
      username: 'maria_blitz',
      email: PRIVATE_VALUES[0]!,
      displayName: PRIVATE_VALUES[1]!,
      phoneNumber: PRIVATE_VALUES[2]!,
      dateOfBirth: PRIVATE_VALUES[3]!,
      avatarUrl: PRIVATE_VALUES[4]!,
      profilePictureUrl: PRIVATE_VALUES[5]!,
    })
    .where(eq(users.id, member.userId));
  await db.update(users).set({ username: 'dono_punt' }).where(eq(users.id, owner.userId));
  const group = await groupForTest(db, { ownerId: owner.userId, memberIds: [member.userId] });
  return { owner, member, group };
}

function expectNoPrivateData(serialised: string) {
  for (const value of PRIVATE_VALUES) expect(serialised).not.toContain(value);
  expect(serialised).not.toContain('@');
  expect(serialised).not.toContain('"userId"');
}

describe('group privacy', () => {
  it('leaves email, display name, phone, birth date and pictures out of every group read', async () => {
    const { owner, member, group } = await arrange();

    const asMember = await loadGroupPage(db, { viewerId: member.userId, groupId: group.id }, NOW);
    const asOwner = await loadGroupPage(db, { viewerId: owner.userId, groupId: group.id }, NOW);
    const listed = await listPlayerGroups(db, member.userId, NOW);
    const outsider = await coachForTest(db, 'team-sf');
    const previewed = await previewInvite(db, { userId: outsider.userId, code: group.code }, NOW);

    expect(asMember!.boards.week.rows.map((row) => row.username)).toContain('maria_blitz');
    expect(previewed.status).toBe('ready');
    for (const read of [asMember, asOwner, listed, previewed])
      expectNoPrivateData(JSON.stringify(read));
  });

  it("gives the member id to the owner's view only, and never on the owner's own row", async () => {
    const { owner, member, group } = await arrange();

    const asOwner = await loadGroupPage(db, { viewerId: owner.userId, groupId: group.id }, NOW);
    const asMember = await loadGroupPage(db, { viewerId: member.userId, groupId: group.id }, NOW);

    for (const kind of RANKING_BOARDS) {
      const ownerRows = asOwner!.boards[kind].rows;
      expect(ownerRows.find((row) => row.username === 'maria_blitz')?.memberId).toBe(member.userId);
      expect(ownerRows.find((row) => row.isMe)?.memberId).toBeNull();
      expect(asMember!.boards[kind].rows.every((row) => row.memberId === null)).toBe(true);
    }
    expect(JSON.stringify(asMember)).not.toContain(owner.userId);
  });
});
