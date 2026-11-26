import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { importProspects } from '@admin/server/actions/importProspects';
import { adminForTest } from '@admin/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000b621';
const PLAYER = '7a1c2b3a-0000-4000-8000-00000000b622';

const TABLE = `| # | nome/handle | canal | link | tipo | evidência | nota de fit | idioma | abordagem | rascunho |
|---|---|---|---|---|---|---|---|---|---|
| 1 | GM Games | Discord | https://discord.com/servers/gm-games | comunidade | sims de GM | 5 | EN | pedir a um mod | "Hi!" |
| 2 | GM Games Forums | fórum | https://forums.gmgames.org | comunidade | fórum | 4 | EN | ler regras | igual ao 1 |
| 3 | BONIZONE | podcast | [localizar] | creator | referência | 4 | PT | tom informal | — |`;

describe('importing the Marketing table or a CSV', () => {
  let db: Database;

  const stored = () =>
    db
      .select({
        handle: partnerProspects.handle,
        channel: partnerProspects.channel,
        url: partnerProspects.url,
        urlKey: partnerProspects.urlKey,
        language: partnerProspects.language,
        status: partnerProspects.status,
        dm: partnerProspects.dm,
        source: partnerProspects.source,
      })
      .from(partnerProspects)
      .orderBy(partnerProspects.handle);

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await adminForTest(db, ADMIN);
    await signUpForTest(db, PLAYER);
  });

  it('stores each row as new, with no link where the table has none', async () => {
    signInForTest(ADMIN);

    const result = await importProspects({ text: TABLE });

    expect(result).toEqual({
      ok: true,
      data: {
        added: ['discord-gm-games', 'forum-gm-games-forums', 'podcast-bonizone'],
        existing: [],
        invalid: [],
      },
    });
    expect(await stored()).toEqual([
      expect.objectContaining({ handle: 'discord-gm-games', dm: 'Hi!', status: 'new' }),
      expect.objectContaining({ handle: 'forum-gm-games-forums', dm: 'Hi!', language: 'en' }),
      expect.objectContaining({
        handle: 'podcast-bonizone',
        url: null,
        urlKey: null,
        source: 'paste',
        dm: null,
      }),
    ]);
  });

  it('stores nothing twice when the same table, or the same links spelled differently, come again', async () => {
    signInForTest(ADMIN);
    await importProspects({ text: TABLE });

    const again = await importProspects({ text: TABLE });
    const csv = await importProspects({
      text: 'channel,name,kind,url,score\ndiscord,Outro nome,community,http://www.discord.com/servers/gm-games/?utm_source=x,3',
    });

    expect(again).toMatchObject({ ok: true, data: { added: [], existing: expect.any(Array) } });
    expect(again.ok && again.data.existing).toHaveLength(3);
    expect(csv).toMatchObject({ ok: true, data: { added: [], existing: ['discord-outro-nome'] } });
    expect(await stored()).toHaveLength(3);
  });

  it('refuses anyone who is not an admin', async () => {
    signInForTest(PLAYER);

    expect(await importProspects({ text: TABLE })).toEqual({ ok: false, error: 'not_found' });
    expect(await stored()).toEqual([]);
  });
});
