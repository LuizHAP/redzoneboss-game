import { leagueIdentity } from '@endzone/database/schema/schema';
import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { initTestDatabase } from '@/tests/testDatabase';

describe('league_identity migration', () => {
  it('holds the real league names in a single row', async () => {
    const db = await initTestDatabase({ seed: false });

    const rows = await db
      .select({
        id: leagueIdentity.id,
        leagueName: leagueIdentity.leagueName,
        leagueShortName: leagueIdentity.leagueShortName,
        afcName: leagueIdentity.afcName,
        nfcName: leagueIdentity.nfcName,
        afcFullName: leagueIdentity.afcFullName,
        nfcFullName: leagueIdentity.nfcFullName,
        finalGameName: leagueIdentity.finalGameName,
      })
      .from(leagueIdentity);

    expect(rows).toEqual([
      {
        id: 'default',
        leagueName: 'NFL',
        leagueShortName: 'NFL',
        afcName: 'AFC',
        nfcName: 'NFC',
        afcFullName: 'American Football Conference',
        nfcFullName: 'National Football Conference',
        finalGameName: 'Super Bowl',
      },
    ]);
  });

  it('lets the site read it with the public key', async () => {
    const db = await initTestDatabase({ seed: false });

    const result = await db.execute(sql`
      select cmd, roles::text[] as roles from pg_policies where tablename = 'league_identity'
    `);
    const policies = (result as unknown as { rows: { cmd: string; roles: string[] }[] }).rows;

    expect(policies).toEqual([{ cmd: 'SELECT', roles: ['anon', 'authenticated'] }]);
  });
});
