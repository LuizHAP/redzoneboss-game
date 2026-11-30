import { describe, expect, it } from 'vitest';

import { prospectRefFromHandle } from './prospectRef';
import { refSchema } from './prospectRoundSchema';

const none = new Set<string>();

describe('prospectRefFromHandle', () => {
  it('keeps a handle that already fits', () => {
    expect(prospectRefFromHandle('reddit-r-football-gm', 'reddit', none)).toBe(
      'reddit-r-football-gm'
    );
  });

  it('turns an underscore into a hyphen', () => {
    expect(prospectRefFromHandle('reddit-r_football_gm', 'reddit', none)).toBe(
      'reddit-r-football-gm'
    );
  });

  it('cuts to 40 characters and drops a trailing hyphen', () => {
    const handle = `${'a'.repeat(39)}_b`;

    expect(prospectRefFromHandle(handle, 'forum', none)).toBe('a'.repeat(39));
    expect(prospectRefFromHandle('b'.repeat(60), 'forum', none)).toBe('b'.repeat(40));
  });

  it('pads a one-letter handle with the channel', () => {
    expect(prospectRefFromHandle('a', 'reddit', none)).toBe('reddit-a');
  });

  it('falls back to the channel when nothing is left', () => {
    expect(prospectRefFromHandle('_', 'reddit', none)).toBe('reddit');
  });

  it('adds a number when the ref is taken', () => {
    expect(prospectRefFromHandle('reddit-gm', 'reddit', new Set(['reddit-gm']))).toBe(
      'reddit-gm-2'
    );
    expect(
      prospectRefFromHandle('reddit-gm', 'reddit', new Set(['reddit-gm', 'reddit-gm-2']))
    ).toBe('reddit-gm-3');
  });

  it('keeps 40 characters when the suffix is added', () => {
    const handle = 'c'.repeat(40);

    expect(prospectRefFromHandle(handle, 'forum', new Set([handle]))).toBe(`${'c'.repeat(38)}-2`);
  });

  it('never answers a taken or reserved-looking value', () => {
    expect(prospectRefFromHandle('instagram', 'other', new Set(['instagram']))).toBe('instagram-2');
    const taken = new Set(['x', 'x-2', 'x-3']);

    expect(taken.has(prospectRefFromHandle('x', 'forum', taken))).toBe(false);
  });

  it('always fits the rule of refSchema and of the database', () => {
    const handles = ['a', '_', '__', 'a_', 'reddit_r_x', '-', 'z'.repeat(60), `${'q'.repeat(39)}_`];

    for (const handle of handles) {
      for (const taken of [none, new Set([handle]), new Set([handle, `${handle}-2`])]) {
        const ref = prospectRefFromHandle(handle, 'discord', taken);

        expect(refSchema.safeParse(ref).success).toBe(true);
        expect(ref).toMatch(/^[a-z0-9-]{2,40}$/);
      }
    }
  });
});
