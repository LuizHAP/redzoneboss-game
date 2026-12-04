import { describe, expect, it } from 'vitest';

import { badgeParts } from './badgeParts';
import type { SceneBadge } from './replayTypes';

const badge = (over: Partial<SceneBadge>): SceneBadge => ({
  label: '+25 YARDS',
  team: 'home',
  withAbbreviation: false,
  ...over,
});

describe('badgeParts', () => {
  it('returns the badge parts when it has them', () => {
    const parts = [{ team: 'away' as const }, ' RET 8'];
    expect(badgeParts(badge({ parts }))).toBe(parts);
  });

  it('puts the team before the label when the badge carries the abbreviation', () => {
    expect(badgeParts(badge({ withAbbreviation: true }))).toEqual([{ team: 'home' }, ' +25 YARDS']);
  });

  it('returns the label alone otherwise', () => {
    expect(badgeParts(badge({}))).toEqual(['+25 YARDS']);
    expect(badgeParts(badge({ withAbbreviation: true, team: null }))).toEqual(['+25 YARDS']);
  });
});
