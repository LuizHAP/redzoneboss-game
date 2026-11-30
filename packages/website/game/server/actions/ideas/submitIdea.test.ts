import { ideas } from '@endzone/database/schema/ideas';
import { teams } from '@endzone/database/schema/teams';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { readActiveCareer } from '@endzone/league/services/career/readActiveCareer';
import { takeMark } from '@endzone/league/services/fastForward/fastForwardMark/fastForwardMark';
import { ideaForTest } from '@endzone/league/testing/ideaForTest';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { submitIdea } from './submitIdea';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { closeGameForTest } from '@game/server/testing/testGameFlag';
import { signInForTest } from '@game/server/testing/testSession';

const PLAYER = '7a1c2b3a-0000-4000-8000-0000000000f5';
const VALID = {
  title: 'Playbook próprio',
  description: 'Montar e salvar jogadas ofensivas para a carreira.',
  showUsername: false,
};

describe('submitting an idea', () => {
  let db: Database;
  const stored = () => db.select().from(ideas);
  const properties = () => serverEventsForTest('idea_submitted').map((sent) => sent.properties);

  beforeEach(async () => {
    db = await openServerTestDatabase();
    await signUpForTest(db, PLAYER);
    signInForTest(PLAYER);
  });

  it('stores the default choice as anonymous and counts 1, 2, 3 in the event', async () => {
    for (const expected of [1, 2, 3]) {
      expect(await submitIdea(VALID)).toEqual({ ok: true, data: { ideasThisWeek: expected } });
    }

    expect(properties()).toEqual([
      { anonymous: true, ideas_this_week: 1 },
      { anonymous: true, ideas_this_week: 2 },
      { anonymous: true, ideas_this_week: 3 },
    ]);
    expect((await stored()).every((row) => !row.showUsername && row.moderation === 'pending')).toBe(
      true
    );
  });

  it('stores the name shown and says so in the event', async () => {
    await submitIdea({ ...VALID, showUsername: true });

    expect((await stored())[0]!.showUsername).toBe(true);
    expect(properties()).toEqual([{ anonymous: false, ideas_this_week: 1 }]);
  });

  it('refuses the fourth idea with the limit message and date, storing nothing and sending nothing', async () => {
    const first = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const author = (await db.select().from(users).where(eq(users.id, PLAYER)))[0]!.id;
    await ideaForTest(db, { authorId: author, createdAt: first });
    await ideaForTest(db, { authorId: author });
    await ideaForTest(db, { authorId: author });

    const answer = await submitIdea(VALID);

    expect(answer).toMatchObject({ ok: false, error: 'not_allowed', code: 'limit_reached' });
    expect(answer).toMatchObject({
      message: expect.stringMatching(
        /^Você já enviou 3 ideias nos últimos 7 dias\. Você poderá enviar outra em \d{2}\/\d{2}\.$/
      ),
    });
    expect(await stored()).toHaveLength(3);
    expect(properties()).toEqual([]);
  });

  it('refuses the name for an account that has not chosen one, but sends it as Anônimo', async () => {
    await db.update(users).set({ usernameChosen: false }).where(eq(users.id, PLAYER));

    expect(await submitIdea({ ...VALID, showUsername: true })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Escolha seu nome de usuário para aparecer com ele.',
      code: 'username_not_chosen',
    });
    expect(await stored()).toEqual([]);
    expect(properties()).toEqual([]);

    expect(await submitIdea(VALID)).toMatchObject({ ok: true });
  });

  it.each([
    ['a 2-character title', { title: 'ab' }, 'Escreva um título de 3 a 80 caracteres.'],
    [
      'a 9-character description',
      { description: 'a'.repeat(9) },
      'Escreva uma descrição de 10 a 500 caracteres.',
    ],
    [
      'a 501-character description',
      { description: 'a'.repeat(501) },
      'A descrição passa de 500 caracteres.',
    ],
    [
      'an empty description',
      { description: '   ' },
      'Escreva uma descrição de 10 a 500 caracteres.',
    ],
  ])('refuses %s with the field message', async (_name, fields, message) => {
    expect(await submitIdea({ ...VALID, ...fields })).toMatchObject({
      ok: false,
      error: 'invalid_input',
      message,
    });
    expect(await stored()).toEqual([]);
    expect(properties()).toEqual([]);
  });

  it('stores HTML and a link as typed', async () => {
    const description = '<b>negrito</b> e https://exemplo.com/x';
    await submitIdea({ ...VALID, description });

    expect((await stored())[0]!.description).toBe(description);
  });

  it('lets an account with no career and a fast-forwarding coach send', async () => {
    expect(await submitIdea(VALID)).toMatchObject({ ok: true });

    const [team] = await db.select({ id: teams.id }).from(teams).limit(1);
    const busy = '7a1c2b3a-0000-4000-8000-0000000000f8';
    await signUpForTest(db, busy, team!.id);
    const career = (await readActiveCareer(db, busy))!;
    const now = new Date();
    await takeMark(
      db,
      career.id,
      {
        adminUserId: busy,
        target: { kind: 'superBowl' },
        fromYear: 2026,
        fromWeek: 1,
        startedAt: now.toISOString(),
        touchedAt: now.toISOString(),
      },
      now
    );
    signInForTest(busy);

    expect(await submitIdea(VALID)).toMatchObject({ ok: true, data: { ideasThisWeek: 1 } });
  });

  it('needs the game open', async () => {
    closeGameForTest();

    expect(await submitIdea(VALID)).toEqual({ ok: false, error: 'game_closed' });
  });
});
