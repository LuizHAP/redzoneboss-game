import { describe, expect, it } from 'vitest';

import { compareVersions, formatVersionTag, parseVersionTag } from './versionTag';

describe('parseVersionTag', () => {
  it('reads v<major>.<minor>.<patch>', () => {
    expect(parseVersionTag('v1.4.0')).toEqual({ major: 1, minor: 4, patch: 0 });
    expect(parseVersionTag('v10.0.12')).toEqual({ major: 10, minor: 0, patch: 12 });
  });

  it.each(['1.4.0', 'v1.4', 'v1.4.0-rc1', 'v01.4.0', 'vx', 'v1.4.0.1', ' v1.4.0', ''])(
    'rejects %j',
    (tag) => {
      expect(parseVersionTag(tag)).toBeUndefined();
    }
  );
});

describe('compareVersions', () => {
  const v = (tag: string) => parseVersionTag(tag)!;

  it('orders by major, then minor, then patch', () => {
    expect(compareVersions(v('v2.0.0'), v('v1.9.9'))).toBeGreaterThan(0);
    expect(compareVersions(v('v1.2.0'), v('v1.10.0'))).toBeLessThan(0);
    expect(compareVersions(v('v1.1.2'), v('v1.1.1'))).toBeGreaterThan(0);
    expect(compareVersions(v('v1.1.1'), v('v1.1.1'))).toBe(0);
  });

  it('puts v1.10.0 after v1.9.0', () => {
    const sorted = ['v1.10.0', 'v1.9.0', 'v1.2.0'].map(v).sort(compareVersions);
    expect(sorted.map(formatVersionTag)).toEqual(['v1.2.0', 'v1.9.0', 'v1.10.0']);
  });
});

describe('formatVersionTag', () => {
  it('writes the tag name', () => {
    expect(formatVersionTag({ major: 1, minor: 4, patch: 0 })).toBe('v1.4.0');
  });
});
