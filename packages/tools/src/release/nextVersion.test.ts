import { parseVersionTag } from '@endzone/shared/utils/versionTag';
import { describe, expect, it } from 'vitest';

import { largestLevel, nextVersion } from './nextVersion';
import type { BumpLevel, Change } from './types';

const change = (level: BumpLevel): Change => ({
  sha: 'a',
  number: undefined,
  title: 't',
  level,
  addedSpecs: [],
});
const tag = (name: string) => parseVersionTag(name);

describe('largestLevel', () => {
  it('lets the largest change win', () => {
    expect(largestLevel([change('patch'), change('minor'), change('patch')])).toBe('minor');
    expect(largestLevel([change('minor'), change('major')])).toBe('major');
    expect(largestLevel([change('patch')])).toBe('patch');
  });
});

describe('nextVersion', () => {
  it('bumps the patch for a patch', () => {
    expect(nextVersion(tag('v1.4.2'), 'patch')).toBe('1.4.3');
  });

  it('resets the patch for a minor and both for a major', () => {
    expect(nextVersion(tag('v1.4.2'), 'minor')).toBe('1.5.0');
    expect(nextVersion(tag('v1.4.2'), 'major')).toBe('2.0.0');
  });

  it('starts from 1.0.0 with no tag', () => {
    expect(nextVersion(undefined, 'patch')).toBe('1.0.1');
    expect(nextVersion(undefined, 'minor')).toBe('1.1.0');
    expect(nextVersion(undefined, 'major')).toBe('2.0.0');
  });
});
