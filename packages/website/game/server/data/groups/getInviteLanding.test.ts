import { groupJoinAttempts } from '@endzone/database/schema/groups';
import { QueryCounter } from '@endzone/database/testing/queryCounter';
import type { Database } from '@endzone/database/types';
import { groupForTest } from '@endzone/league/testing/groupForTest';
import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { getInviteLanding } from './getInviteLanding';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';
import { closeGameForTest } from '@game/server/testing/testGameFlag';

const OWNER = '7a1c2b3a-0000-4000-8000-0000000000f1';
const CODE = 'K7M4QX9P';
const counter = new QueryCounter();

describe('the invite landing read', () => {
  let db: Database;
  let player: Awaited<ReturnType<typeof teamPlayerForTest>>;
  let group: { id: string; code: string };

  beforeEach(async () => {
    counter.reset();
    db = await openServerTestDatabase({ logger: counter });
    player = await teamPlayerForTest(db);
    await signUpForTest(db, OWNER);
    group = await groupForTest(db, { ownerId: OWNER, code: CODE, name: 'Os Cornetas' });
  });

  it.each([CODE, 'H3TWR8NB', 'abc'])(
    'gives a visitor the same view with no read, for %s',
    async (raw) => {
      counter.reset();

      const view = await getInviteLanding(null, raw);

      expect(view.kind).toBe('visitor');
      expect(counter.count()).toBe(0);
      expect(JSON.stringify(view)).not.toContain('Cornetas');
    }
  );

  it('sends a visitor with a malformed code to the join page with no code', async () => {
    expect(await getInviteLanding(null, 'abc')).toEqual({
      kind: 'visitor',
      joinPath: '/play/groups/join',
    });
    expect(await getInviteLanding(null, 'k7m4-qx9p')).toEqual({
      kind: 'visitor',
      joinPath: '/play/groups/join?code=K7M4QX9P',
    });
  });

  it('gives a signed-in player the group to join, with their username and no email', async () => {
    const view = await getInviteLanding(player, CODE.toLowerCase());

    expect(view).toEqual({
      kind: 'ready',
      code: CODE,
      username: player.username,
      preview: { name: 'Os Cornetas', memberCount: 1 },
    });
    expect(JSON.stringify(view)).not.toContain('@');
  });

  it('tells a member the group is theirs', async () => {
    await db.execute(
      sql`insert into group_members (group_id, user_id) values (${group.id}, ${player.userId})`
    );

    expect(await getInviteLanding(player, CODE)).toEqual({
      kind: 'already_member',
      groupId: group.id,
    });
  });

  it('answers wrong_code for an unknown code and counts it', async () => {
    expect(await getInviteLanding(player, 'H3TWR8NB')).toEqual({ kind: 'wrong_code' });
    expect(await db.select().from(groupJoinAttempts)).toHaveLength(1);
  });

  it('answers locked with the minutes after 5 wrong codes', async () => {
    await db.execute(
      sql`insert into group_join_attempts (user_id, attempted_at)
          select ${player.userId}, now() - make_interval(mins => n) from generate_series(1, 5) n`
    );

    const view = await getInviteLanding(player, CODE);

    expect(view).toMatchObject({ kind: 'locked' });
    expect(await db.select().from(groupJoinAttempts)).toHaveLength(5);
  });

  it('asks a player with no username chosen to choose one, before any read of the group', async () => {
    await db.execute(sql`update users set username_chosen = false where id = ${player.userId}`);
    counter.reset();

    const view = await getInviteLanding({ ...player, usernameChosen: false }, CODE);

    expect(view).toEqual({
      kind: 'username_not_chosen',
      joinPath: '/play/groups/join?code=K7M4QX9P',
    });
    expect(counter.count()).toBe(0);
    expect(await db.select().from(groupJoinAttempts)).toEqual([]);
  });

  it('closes the page for a player the closed game is shut to', async () => {
    closeGameForTest();

    expect(await getInviteLanding({ ...player, invited: false, admin: false }, CODE)).toEqual({
      kind: 'closed',
    });
  });
});
