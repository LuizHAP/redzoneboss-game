import { describe, expect, it } from 'vitest';

import { parseReleaseArguments } from './parseReleaseArguments';

describe('parseReleaseArguments', () => {
  it('reads --commit and --url', () => {
    expect(parseReleaseArguments(['--commit', 'abc1234', '--url', 'https://x.vercel.app'])).toEqual(
      {
        kind: 'ok',
        commit: 'abc1234',
        address: 'https://x.vercel.app',
      }
    );
  });

  it('needs only --commit', () => {
    expect(parseReleaseArguments(['--commit', 'abc1234'])).toEqual({
      kind: 'ok',
      commit: 'abc1234',
      address: undefined,
    });
  });

  it.each([['ftp://x'], ['not a url'], ['']])('counts --url %j as no address', (url) => {
    expect(parseReleaseArguments(['--commit', 'abc1234', '--url', url])).toMatchObject({
      kind: 'ok',
      address: undefined,
    });
  });

  it.each([
    [[]],
    [['--url', 'https://x']],
    [['--commit']],
    [['--commit', 'a', '--commit', 'b']],
    [['--commit', 'a', '--url', 'https://x', '--url', 'https://y']],
    [['--commit', 'a', '--force']],
    [['--commit', 'a', 'extra']],
    [['--commit', '--url', 'https://x']],
  ])('is a usage error for %j', (argv) => {
    expect(parseReleaseArguments(argv)).toEqual({
      kind: 'usage',
      text: [
        'Usage: yarn release --commit <sha> [--url <deploy address>]',
        '  Records the release of a published commit: a tag and a GitHub Release. Safe to run again.',
      ].join('\n'),
    });
  });
});
