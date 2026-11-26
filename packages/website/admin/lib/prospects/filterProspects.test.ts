import { describe, expect, it } from 'vitest';

import { filterProspects } from './filterProspects';
import { prospectTotals } from './prospectTotals';
import type { ProspectRow } from './types';

function row(
  handle: string,
  status: ProspectRow['status'],
  ref: string | null = null
): ProspectRow {
  return {
    id: handle,
    handle,
    name: `Perfil ${handle.toUpperCase()}`,
    kind: 'podcast',
    channel: 'x',
    url: null,
    sourceUrl: null,
    language: null,
    lastContactAt: null,
    followers: null,
    followersVerified: false,
    band: '1k-10k',
    score: 3,
    ref,
    review: false,
    why: null,
    notes: null,
    dm: null,
    followUp: null,
    status,
    statusAt: '2026-10-24T12:00:00.000Z',
    statusBy: null,
    statusAdmin: null,
    statusNote: null,
    signups: 0,
  };
}

const ROWS = [row('alpha', 'new', 'link-alpha'), row('bravo', 'dm_sent'), row('charlie', 'new')];

describe('the pipeline filters', () => {
  it('searches the handle (with or without @), the name and the link', () => {
    expect(filterProspects(ROWS, '@ALPHA', 'all').map(({ handle }) => handle)).toEqual(['alpha']);
    expect(filterProspects(ROWS, 'perfil bravo', 'all').map(({ handle }) => handle)).toEqual([
      'bravo',
    ]);
    expect(filterProspects(ROWS, 'link-al', 'all').map(({ handle }) => handle)).toEqual(['alpha']);
  });

  it('keeps only the chosen status', () => {
    expect(filterProspects(ROWS, '', 'new').map(({ handle }) => handle)).toEqual([
      'alpha',
      'charlie',
    ]);
  });

  it('counts the prospects in each status', () => {
    expect(prospectTotals(ROWS)).toMatchObject({ new: 2, dm_sent: 1, accepted: 0 });
  });
});
