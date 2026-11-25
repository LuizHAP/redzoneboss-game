import type { VersionParts } from '../types/releaseNotes';

const VERSION_TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function parseVersionTag(tag: string): VersionParts | undefined {
  const match = VERSION_TAG.exec(tag);
  if (match === null) return undefined;
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

export function compareVersions(a: VersionParts, b: VersionParts): number {
  return a.major - b.major || a.minor - b.minor || a.patch - b.patch;
}

export function formatVersionTag({ major, minor, patch }: VersionParts): string {
  return `v${major}.${minor}.${patch}`;
}
