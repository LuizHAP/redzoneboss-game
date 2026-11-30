import { partnerApplications } from '@endzone/database/schema/partnerApplications';
import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import { partnerProspectStatusChanges } from '@endzone/database/schema/partnerProspectStatusChanges';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { setProspectStatus } from '@admin/server/actions/setProspectStatus';
import { listApplications } from '@admin/server/data/listApplications';
import { listProspects } from '@admin/server/data/listProspects';
import { listSignupSources } from '@admin/server/data/listSignupSources';
import { changeProspectStatus } from '@admin/server/prospects/changeProspectStatus';
import { eraseProspect } from '@admin/server/prospects/queueChanges';
import { adminForTest } from '@admin/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000b611';
const PLAYER = '7a1c2b3a-0000-4000-8000-00000000b612';

async function signUpThrough(db: Database, email: string, source: string) {
  await db.execute(
    sql`insert into public.newsletter_signups (email, name, language, source)
        values (${email}, 'Fã', 'pt-BR', ${source})`
  );
}

describe('the partner pipeline', () => {
  let db: Database;
  let prospectId: string;

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await adminForTest(db, ADMIN);
    await signUpForTest(db, PLAYER);
    const [prospect] = await db
      .insert(partnerProspects)
      .values([
        {
          handle: 'marcus',
          name: 'Marcus',
          kind: 'podcast',
          score: 4,
          band: '1k-10k',
          ref: 'marcus-rovere',
          source: 'paste',
        },
        { handle: 'top', name: 'Top', kind: 'fantasy', score: 5, band: '10k-50k', source: 'bot' },
      ])
      .returning({ id: partnerProspects.id });
    prospectId = prospect!.id;
  });

  it('records a status change with its time and who made it, once per real change', async () => {
    signInForTest(ADMIN);

    const result = await setProspectStatus({ id: prospectId, status: 'dm_sent' });
    await setProspectStatus({ id: prospectId, status: 'dm_sent' });

    expect(result).toEqual({ ok: true, data: { status: 'dm_sent', statusAt: expect.any(String) } });
    const [row] = await db
      .select()
      .from(partnerProspects)
      .where(eq(partnerProspects.id, prospectId));
    expect(row?.status).toBe('dm_sent');
    expect(row!.statusAt.toISOString()).toBe(result.ok ? result.data.statusAt : '');
    expect(await db.select().from(partnerProspectStatusChanges)).toMatchObject([
      { prospectId, status: 'dm_sent', changedBy: ADMIN, source: 'admin', note: null },
    ]);
  });

  it('refuses a status change from anyone who is not an admin, and an unknown prospect', async () => {
    signInForTest(PLAYER);
    expect(await setProspectStatus({ id: prospectId, status: 'accepted' })).toEqual({
      ok: false,
      error: 'not_found',
    });

    signInForTest(ADMIN);
    expect(
      await setProspectStatus({ id: '7a1c2b3a-0000-4000-8000-0000000000ff', status: 'accepted' })
    ).toMatchObject({ ok: false, error: 'not_allowed' });
    expect(await db.select().from(partnerProspectStatusChanges)).toEqual([]);
  });

  it('lists the prospects best score first, each with the sign-ups its link brought', async () => {
    await signUpThrough(db, 'a@example.test', 'marcus-rovere');
    await signUpThrough(db, 'b@example.test', 'marcus-rovere');
    await signUpThrough(db, 'c@example.test', 'website');

    const rows = await listProspects(db);

    expect(rows.map(({ handle, signups }) => [handle, signups])).toEqual([
      ['top', 0],
      ['marcus', 2],
    ]);
  });

  // The panel showed when a status changed but not that the bot changed it.
  it("lists who made each prospect's latest change, and its note", async () => {
    const authors = async () =>
      (await listProspects(db)).map(({ handle, statusBy, statusAdmin, statusNote }) => ({
        handle,
        statusBy,
        statusAdmin,
        statusNote,
      }));
    expect(await authors()).toEqual([
      { handle: 'top', statusBy: null, statusAdmin: null, statusNote: null },
      { handle: 'marcus', statusBy: null, statusAdmin: null, statusNote: null },
    ]);

    signInForTest(ADMIN);
    await setProspectStatus({ id: prospectId, status: 'dm_sent' });
    await changeProspectStatus(db, {
      prospect: { handle: 'top' },
      status: 'replied',
      note: 'e-mail para o invite: top@example.com',
      author: { source: 'bot' },
    });
    await changeProspectStatus(db, {
      prospect: { handle: 'marcus' },
      status: 'follow_up',
      note: null,
      author: { source: 'admin', userId: ADMIN },
    });

    const [admin] = await db
      .select({ username: users.username })
      .from(users)
      .where(eq(users.id, ADMIN));
    expect(await authors()).toEqual([
      {
        handle: 'top',
        statusBy: 'bot',
        statusAdmin: null,
        statusNote: 'e-mail para o invite: top@example.com',
      },
      { handle: 'marcus', statusBy: 'admin', statusAdmin: admin!.username, statusNote: null },
    ]);
  });

  it('lists each source that brought sign-ups, with the prospect whose link it is', async () => {
    await signUpThrough(db, 'a@example.test', 'marcus-rovere');
    await signUpThrough(db, 'b@example.test', 'x');
    await signUpThrough(db, 'c@example.test', 'x');
    await signUpThrough(db, 'd@example.test', 'website');

    expect(await listSignupSources(db)).toEqual([
      {
        source: 'x',
        signups: 2,
        lastAt: expect.any(String),
        prospectHandle: null,
        prospectName: null,
        prospectChannel: null,
      },
      {
        source: 'marcus-rovere',
        signups: 1,
        lastAt: expect.any(String),
        prospectHandle: 'marcus',
        prospectName: 'Marcus',
        prospectChannel: 'x',
      },
    ]);
  });

  describe('the sources of prospects off X', () => {
    async function addOffX(
      handle: string,
      ref: string | null,
      status: 'approved' | 'do_not_contact' = 'approved'
    ) {
      const [row] = await db
        .insert(partnerProspects)
        .values({
          handle,
          name: 'r/Football GM',
          kind: 'community',
          channel: 'reddit',
          status,
          ref,
          score: 3,
          band: 'unknown',
          source: 'paste',
        })
        .returning({ id: partnerProspects.id });
      return row!.id;
    }

    it('lists an off-X prospect by its name and channel', async () => {
      await addOffX('reddit-football-gm', 'reddit-football-gm');
      await signUpThrough(db, 'a@example.test', 'reddit-football-gm');
      await signUpThrough(db, 'b@example.test', 'reddit-football-gm');

      expect(await listSignupSources(db)).toContainEqual({
        source: 'reddit-football-gm',
        signups: 2,
        lastAt: expect.any(String),
        prospectHandle: 'reddit-football-gm',
        prospectName: 'r/Football GM',
        prospectChannel: 'reddit',
      });
    });

    it('lists a prospect whose link has no sign-up yet, with 0', async () => {
      await addOffX('reddit-football-gm', 'reddit-football-gm');

      expect(await listSignupSources(db)).toContainEqual({
        source: 'reddit-football-gm',
        signups: 0,
        lastAt: null,
        prospectHandle: 'reddit-football-gm',
        prospectName: 'r/Football GM',
        prospectChannel: 'reddit',
      });
    });

    it('does not list an erased prospect and keeps its old sign-ups under their source', async () => {
      const id = await addOffX('reddit-football-gm', 'reddit-football-gm');
      const idle = await addOffX('discord-idle', 'discord-idle');
      await addOffX('forum-silenced', 'forum-silenced', 'do_not_contact');
      await signUpThrough(db, 'a@example.test', 'reddit-football-gm');
      await eraseProspect(db, { id, adminId: ADMIN });
      await eraseProspect(db, { id: idle, adminId: ADMIN });

      const rows = await listSignupSources(db);

      expect(rows.map((row) => row.source)).not.toContain('discord-idle');
      expect(rows.map((row) => row.source)).not.toContain('forum-silenced');
      expect(rows.find((row) => row.source === 'reddit-football-gm')).toEqual({
        source: 'reddit-football-gm',
        signups: 1,
        lastAt: expect.any(String),
        prospectHandle: null,
        prospectName: null,
        prospectChannel: null,
      });
    });

    it('does not list sign-ups from website', async () => {
      await signUpThrough(db, 'a@example.test', 'website');

      expect((await listSignupSources(db)).map((row) => row.source)).not.toContain('website');
    });

    it('orders by sign-ups, then source', async () => {
      await addOffX('forum-b', 'forum-b');
      await addOffX('forum-a', 'forum-a');
      await addOffX('forum-c', 'forum-c');
      await signUpThrough(db, 'a@example.test', 'forum-c');

      expect((await listSignupSources(db)).map((row) => row.source)).toEqual([
        'forum-c',
        'forum-a',
        'forum-b',
        'marcus-rovere',
      ]);
    });
  });

  it('lists the /partners applications newest first', async () => {
    const application = {
      profileUrl: 'https://x.com/exemplo',
      platform: 'x',
      audience: '1k-10k',
      consentedAt: new Date(),
    };
    await db.insert(partnerApplications).values([
      {
        ...application,
        name: 'Antiga',
        email: 'antiga@example.test',
        createdAt: new Date('2026-10-20T12:00:00Z'),
      },
      {
        ...application,
        name: 'Nova',
        email: 'nova@example.test',
        createdAt: new Date('2026-10-23T12:00:00Z'),
      },
    ]);

    expect((await listApplications(db)).map(({ name }) => name)).toEqual(['Nova', 'Antiga']);
  });
});
