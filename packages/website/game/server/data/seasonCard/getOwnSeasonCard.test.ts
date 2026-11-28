import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { getOwnSeasonCard } from './getOwnSeasonCard';

import { createSeasonCard } from '@game/server/actions/seasonCard/createSeasonCard';
import type { TeamPlayer } from '@game/server/session/types';
import { playerForTest } from '@game/server/testing/playerForTest';
import { completeSeasonForTest } from '@game/server/testing/seasonCardForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamPlayerForTest } from '@game/server/testing/teamPlayerForTest';

const OTHER = '7a1c2b3a-0000-4000-8000-0000000000dd';

describe("reading the coach's own season card", () => {
  let db: Database;
  let player: TeamPlayer;

  beforeEach(async () => {
    db = await openServerTestDatabase();
    player = await teamPlayerForTest(db);
    await completeSeasonForTest(db, player);
  });

  it('answers nothing before the card and the card once made', async () => {
    expect(await getOwnSeasonCard(player)).toBeNull();

    const created = await createSeasonCard();

    if (!created.ok) throw new Error(`the card was not created: ${created.error}`);
    expect(await getOwnSeasonCard(player)).toEqual(created.data);
  });

  it("never answers another coach's card", async () => {
    await signUpForTest(db, OTHER, 'team-sea');
    const other = (await playerForTest(OTHER)) as TeamPlayer;
    await completeSeasonForTest(db, other);
    expect((await createSeasonCard()).ok).toBe(true);

    expect(await getOwnSeasonCard(player)).toBeNull();
    expect(await getOwnSeasonCard(other)).toEqual(expect.objectContaining({ year: 2026 }));
  });
});
