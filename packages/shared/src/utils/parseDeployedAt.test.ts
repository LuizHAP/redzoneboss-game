import { describe, expect, it } from 'vitest';

import { formatReleaseBody } from './formatReleaseBody';
import { parseDeployedAt } from './parseDeployedAt';
import { parseReleaseBody } from './parseReleaseBody';

const bodyAt = (deployedAt: string) =>
  formatReleaseBody({
    version: '1.5.0',
    tag: 'v1.5.0',
    previousTag: undefined,
    deployedAt,
    commit: 'a'.repeat(40),
    repository: 'o/r',
    address: undefined,
    changes: [],
    earlierHistoryNotCovered: false,
    playerItems: ['A feature'],
  });

describe('parseDeployedAt', () => {
  it('gives back the date formatReleaseBody wrote, as parseReleaseBody reads it', () => {
    const body = bodyAt('2026-11-25T14:03:00Z');

    expect(parseDeployedAt(body)).toBe('2026-11-25T14:03:00Z');
    expect(parseDeployedAt(body)).toBe(parseReleaseBody(body)?.deployedAt);
  });

  it('reads CRLF lines', () => {
    expect(parseDeployedAt(bodyAt('2026-11-25T14:03:00Z').replace(/\n/g, '\r\n'))).toBe(
      '2026-11-25T14:03:00Z'
    );
  });

  it.each([
    ['a missing Deployed line', '## Deploy\n\n- Version: v1.5.0\n'],
    ['a bad date', bodyAt('2026-13-45T14:03:00Z')],
    ['a Deployed line outside Deploy', '## Changes\n\n- Deployed: 2026-11-25T14:03:00Z\n'],
    [
      'a Deployed line after the Deploy section ended',
      '## Deploy\n\n## Other\n- Deployed: 2026-11-25T14:03:00Z\n',
    ],
  ])('gives none for %s', (_name, body) => {
    expect(parseDeployedAt(body)).toBeUndefined();
  });
});
