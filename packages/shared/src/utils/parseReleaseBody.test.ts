import { describe, expect, it } from 'vitest';

import { formatReleaseBody } from './formatReleaseBody';
import { parseReleaseBody } from './parseReleaseBody';

const base = {
  version: '1.5.0',
  tag: 'v1.5.0',
  previousTag: 'v1.4.0',
  deployedAt: '2026-11-25T14:03:00Z',
  commit: 'abc1234def5678abc1234def5678abc1234def56',
  repository: 'endzone-manager/endzone-simulator',
  address: 'https://redzone-xxxx.vercel.app',
  changes: [{ number: 1, shortSha: 'aaaaaaa', title: 'x' }],
  earlierHistoryNotCovered: false,
  playerItems: ['One feature', 'Fixes and improvements'],
};

const valid = formatReleaseBody(base);

describe('parseReleaseBody', () => {
  it('reads back what formatReleaseBody wrote', () => {
    expect(parseReleaseBody(valid)).toEqual({
      deployedAt: '2026-11-25T14:03:00Z',
      items: ['One feature', 'Fixes and improvements'],
    });
  });

  it('returns undefined without the For players heading', () => {
    expect(parseReleaseBody(valid.replace('## For players', '## Something else'))).toBeUndefined();
  });

  it('returns undefined when For players has no bullet', () => {
    expect(parseReleaseBody(formatReleaseBody({ ...base, playerItems: [] }))).toBeUndefined();
  });

  it('returns undefined without a Deployed line or with a bad date', () => {
    expect(parseReleaseBody(valid.replace(/- Deployed: .*\n/, ''))).toBeUndefined();
    expect(
      parseReleaseBody(valid.replace('2026-11-25T14:03:00Z', '2026-13-45T14:03:00Z'))
    ).toBeUndefined();
    expect(parseReleaseBody(valid.replace('2026-11-25T14:03:00Z', 'yesterday'))).toBeUndefined();
  });

  it('accepts CRLF line endings', () => {
    expect(parseReleaseBody(valid.replace(/\n/g, '\r\n'))?.items).toEqual([
      'One feature',
      'Fixes and improvements',
    ]);
  });

  it('ignores notes added by hand elsewhere', () => {
    const body = `Hand-written intro\n\n${valid}\n## Notes\n\n- Not a player item\n`;

    expect(parseReleaseBody(body)?.items).toEqual(['One feature', 'Fixes and improvements']);
  });

  it('keeps items as plain text', () => {
    const body = formatReleaseBody({ ...base, playerItems: ['<script>alert(1)</script>'] });

    expect(parseReleaseBody(body)?.items).toEqual(['<script>alert(1)</script>']);
  });
});
