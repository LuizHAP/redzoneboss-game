import { describe, expect, it } from 'vitest';

import type { ProspectRow } from './types';
import { WEEKLY_QUEUE_SIZE, weeklyQueue } from './weeklyQueue';

function row(id: string, over: Partial<ProspectRow> = {}): ProspectRow {
  return {
    id,
    handle: id,
    name: id,
    kind: 'community',
    channel: 'discord',
    url: null,
    sourceUrl: null,
    language: null,
    lastContactAt: null,
    followers: null,
    followersVerified: false,
    band: 'unknown',
    score: 3,
    ref: null,
    review: false,
    why: null,
    notes: null,
    dm: null,
    followUp: null,
    status: 'new',
    statusAt: '2026-11-25T12:00:00.000Z',
    statusBy: null,
    statusAdmin: null,
    statusNote: null,
    signups: 0,
    ...over,
  };
}

describe('the weekly queue', () => {
  it('holds only prospects off X that wait: never the X accounts, never the contacted', () => {
    const queue = weeklyQueue([
      row('a'),
      row('x', { channel: 'x' }),
      row('b', { status: 'contacted' }),
      row('c', { status: 'do_not_contact' }),
      row('d', { status: 'declined' }),
      row('e', { status: 'qualified' }),
    ]);

    expect(queue.map(({ id }) => id)).toEqual(['a', 'e']);
  });

  it('puts the approved first, then the best score, keeping the order of equal scores', () => {
    const queue = weeklyQueue([
      row('low', { score: 2 }),
      row('top', { score: 5 }),
      row('mid1', { score: 4 }),
      row('mid2', { score: 4 }),
      row('ready', { score: 1, status: 'approved' }),
    ]);

    expect(queue.map(({ id }) => id)).toEqual(['ready', 'top', 'mid1', 'mid2', 'low']);
  });

  it('is cut at ten a week by default, and at the size asked', () => {
    const many = Array.from({ length: 14 }, (_, index) => row(`p${index}`));

    expect(WEEKLY_QUEUE_SIZE).toBe(10);
    expect(weeklyQueue(many)).toHaveLength(10);
    expect(weeklyQueue(many, 3)).toHaveLength(3);
  });
});
