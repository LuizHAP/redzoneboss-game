import type { VersionParts } from '@endzone/shared/types/releaseNotes';

import type { BumpLevel, Change } from './types';

const RANK: Record<BumpLevel, number> = { patch: 0, minor: 1, major: 2 };
const BASELINE: VersionParts = { major: 1, minor: 0, patch: 0 };

export function largestLevel(changes: Change[]): BumpLevel {
  return changes.reduce<BumpLevel>(
    (largest, { level }) => (RANK[level] > RANK[largest] ? level : largest),
    'patch'
  );
}

export function nextVersion(latest: VersionParts | undefined, level: BumpLevel): string {
  const { major, minor, patch } = latest ?? BASELINE;
  if (level === 'major') return `${major + 1}.0.0`;
  if (level === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}
