import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { beforeEach, describe, expect, it } from 'vitest';

import { listFranchises } from './listFranchises';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

const PUBLIC = join(__dirname, '../../../../public');

describe('the franchises', () => {
  beforeEach(async () => {
    await openServerTestDatabase();
  });

  it('are the 32 teams by conference, division and name, each with its stadium', async () => {
    const franchises = await listFranchises();

    expect(franchises).toHaveLength(32);
    const order = franchises.map((team) => `${team.conference}|${team.division}|${team.name}`);
    expect(order).toEqual([...order].sort());
    expect(franchises.every((team) => team.stadiumId.length > 0)).toBe(true);
    expect(franchises.some((team) => 'logoUrl' in team && team.logoUrl === null)).toBe(false);
  });

  it('each come with its own logo, a file the site serves with its dark-background version', async () => {
    const logos = (await listFranchises()).map((team) => team.logoUrl);

    expect(new Set(logos).size).toBe(32);
    const missing = logos.filter(
      (logo) =>
        logo === undefined ||
        !/^\/teamLogos\/[a-z]+\.png$/.test(logo) ||
        !existsSync(join(PUBLIC, logo)) ||
        !existsSync(join(PUBLIC, logo.replace('/teamLogos/', '/teamLogos/dark/')))
    );
    expect(missing).toEqual([]);
  });
});
