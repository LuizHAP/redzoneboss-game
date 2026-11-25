import { describe, expect, it } from 'vitest';

import { formatReleaseOutcome } from './formatReleaseOutcome';

const SHA = 'abc1234def5678abc1234def5678abc1234def56';
const URL = 'https://github.com/o/r/releases/tag/v1.5.0';

describe('formatReleaseOutcome', () => {
  it('says Released first and ends with the version for a new record', () => {
    expect(
      formatReleaseOutcome(
        { kind: 'recorded', version: 'v1.5.0', releaseUrl: URL, completed: false },
        SHA
      )
    ).toEqual({ stdout: [`Released v1.5.0: ${URL}`, 'Version: v1.5.0'], stderr: [], exitCode: 0 });
  });

  it('says Completed the record for the missing parts of an existing tag', () => {
    const { stdout } = formatReleaseOutcome(
      { kind: 'recorded', version: 'v1.5.0', releaseUrl: URL, completed: true },
      SHA
    );

    expect(stdout).toEqual([`Completed the record of v1.5.0: ${URL}`, 'Version: v1.5.0']);
  });

  it('says Already released as for a commit with its tag and Release', () => {
    const output = formatReleaseOutcome(
      { kind: 'alreadyReleased', version: 'v1.4.1', releaseUrl: URL },
      SHA
    );

    expect(output).toEqual({
      stdout: [`Already released as v1.4.1: ${URL}`, 'Version: v1.4.1'],
      stderr: [],
      exitCode: 0,
    });
  });

  it('says the commit is already part of a later release', () => {
    expect(formatReleaseOutcome({ kind: 'covered', version: 'v1.5.0', commit: SHA }, SHA)).toEqual({
      stdout: ['Commit abc1234 is already part of v1.5.0; nothing to record.', 'Version: v1.5.0'],
      stderr: [],
      exitCode: 0,
    });
  });
});
