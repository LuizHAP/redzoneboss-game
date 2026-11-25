import { describe, expect, it } from 'vitest';

import { formatReleaseBody } from './formatReleaseBody';
import type { ReleaseBodyInput } from '../types/releaseNotes';

const SHA = 'abc1234def5678abc1234def5678abc1234def56';

function input(overrides: Partial<ReleaseBodyInput> = {}): ReleaseBodyInput {
  return {
    version: '1.5.0',
    tag: 'v1.5.0',
    previousTag: 'v1.4.0',
    deployedAt: '2026-11-25T14:03:00Z',
    commit: SHA,
    repository: 'endzone-manager/endzone-simulator',
    address: 'https://redzone-xxxx.vercel.app',
    changes: [
      { number: 121, shortSha: 'aaaaaaa', title: 'RED-121: Ferramentas' },
      { number: undefined, shortSha: '029a7c2', title: 'Fix the thing nobody numbered' },
    ],
    earlierHistoryNotCovered: false,
    playerItems: ['The league leaders open the player page', 'Fixes and improvements'],
    ...overrides,
  };
}

describe('formatReleaseBody', () => {
  it('writes the three sections in order with the contract layout', () => {
    expect(formatReleaseBody(input())).toBe(
      [
        '## Deploy',
        '',
        '- Version: v1.5.0',
        '- Deployed: 2026-11-25T14:03:00Z',
        `- Commit: [${SHA}](https://github.com/endzone-manager/endzone-simulator/commit/${SHA})`,
        '- Address: https://redzone-xxxx.vercel.app',
        '- Compare: [v1.4.0...v1.5.0](https://github.com/endzone-manager/endzone-simulator/compare/v1.4.0...v1.5.0)',
        '',
        '## Changes',
        '',
        '- #121 RED-121: Ferramentas',
        '- 029a7c2 Fix the thing nobody numbered',
        '',
        '## For players',
        '',
        '- The league leaders open the player page',
        '- Fixes and improvements',
        '',
      ].join('\n')
    );
  });

  it('leaves Compare out with no previous tag and says the address is not available', () => {
    const body = formatReleaseBody(input({ previousTag: undefined, address: undefined }));

    expect(body).not.toContain('Compare');
    expect(body).toContain('- Address: not available');
  });

  it('adds the earlier-history line after the changes on the first release', () => {
    const body = formatReleaseBody(
      input({
        previousTag: undefined,
        earlierHistoryNotCovered: true,
        changes: [{ number: 5, shortSha: 'aaaaaaa', title: 'one' }],
      })
    );

    expect(body).toContain(
      '- #5 one\n\nEarlier history is not covered by this release.\n\n## For players'
    );
  });
});
