import { describe, expect, it } from 'vitest';

import { formatReleaseFailure } from './formatReleaseFailure';
import type { ReleaseOutcome } from './types';

const SHA = 'abc1234def5678abc1234def5678abc1234def56';
const base = {
  kind: 'notRecorded',
  step: 'push',
  version: 'v1.5.0',
  reason: 'network down',
  finish: `yarn release --commit ${SHA} --url https://x.app`,
} as const satisfies ReleaseOutcome;

describe('formatReleaseFailure', () => {
  it('writes the block of the contract on stderr and exits 1', () => {
    expect(formatReleaseFailure(base, SHA)).toEqual({
      stdout: [],
      stderr: [
        'The site is published, but the release is not recorded.',
        '  Version   v1.5.0',
        '  Commit    abc1234',
        '  Step      push',
        '  Why       network down',
        `  Finish    yarn release --commit ${SHA} --url https://x.app`,
      ],
      exitCode: 1,
    });
  });

  it('never starts with "Published "', () => {
    expect(formatReleaseFailure(base, SHA).stderr[0]).not.toMatch(/^Published /);
  });

  it('says the version was not chosen yet', () => {
    const { stderr } = formatReleaseFailure({ ...base, version: undefined }, SHA);

    expect(stderr).toContain('  Version   not chosen yet');
  });

  it('adds the local-tag note on a collision after the tag was made', () => {
    const { stderr } = formatReleaseFailure(
      { ...base, step: 'collision', localTagKept: 'v1.5.0' },
      SHA
    );

    expect(stderr.at(-1)).toBe(
      'The local tag v1.5.0 stays. Fix by hand (git tag -d v1.5.0), then run the Finish command.'
    );
  });
});
