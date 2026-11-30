import { ideaVotes, ideas } from '@endzone/database/schema/ideas';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { approveIdea } from '@admin/server/actions/approveIdea';
import { declineIdea } from '@admin/server/actions/declineIdea';
import { editIdeaTitle } from '@admin/server/actions/editIdeaTitle';
import { setIdeaStatus } from '@admin/server/actions/setIdeaStatus';
import { adminForTest } from '@admin/server/testing/adminForTest';
import { setIdeaVote } from '@game/server/actions/ideas/setIdeaVote';
import { submitIdea } from '@game/server/actions/ideas/submitIdea';
import { getIdeasBoard } from '@game/server/data/ideas/getIdeasBoard';
import { playerForTest } from '@game/server/testing/playerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000b721';
const AUTHOR = '7a1c2b3a-0000-4000-8000-00000000b722';
const VOTER = '7a1c2b3a-0000-4000-8000-00000000b723';

describe('an idea from submission to the board', () => {
  let db: Database;

  const boardFor = async (who: string) => {
    const player = await playerForTest(who);
    return (await getIdeasBoard(player)).ideas;
  };

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await adminForTest(db, ADMIN);
    await signUpForTest(db, AUTHOR);
    await signUpForTest(db, VOTER);
  });

  it('waits for approval, shows with its status, title and votes, and hides when declined', async () => {
    signInForTest(AUTHOR);
    await submitIdea({
      title: 'Playbook próprio',
      description: 'Montar e salvar jogadas ofensivas.',
      showUsername: false,
    });
    const [row] = await db.select().from(ideas);
    expect(row).toMatchObject({ moderation: 'pending', status: 'voting' });
    expect(await boardFor(AUTHOR)).toEqual([]);

    signInForTest(ADMIN);
    await approveIdea({ id: row!.id });
    expect(await boardFor(VOTER)).toEqual([
      expect.objectContaining({
        id: row!.id,
        status: 'voting',
        votes: 0,
        author: null,
        createdAt: new Date(row!.createdAt).toISOString(),
      }),
    ]);

    signInForTest(VOTER);
    await setIdeaVote({ ideaId: row!.id, voted: true });

    signInForTest(ADMIN);
    await setIdeaStatus({ id: row!.id, status: 'planned' });
    await editIdeaTitle({ id: row!.id, title: 'Playbooks salvos' });
    expect((await boardFor(VOTER))[0]).toMatchObject({
      status: 'planned',
      title: 'Playbooks salvos',
      votes: 1,
      voted: true,
    });

    signInForTest(ADMIN);
    await declineIdea({ id: row!.id, reason: 'Fora do escopo' });
    expect(await boardFor(VOTER)).toEqual([]);
    expect(await db.select().from(ideaVotes)).toHaveLength(1);

    signInForTest(ADMIN);
    await approveIdea({ id: row!.id });
    expect((await boardFor(VOTER))[0]).toMatchObject({ votes: 1, voted: true });
  });
});
