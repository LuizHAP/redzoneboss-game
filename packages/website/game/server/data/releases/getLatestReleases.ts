import 'server-only';

import type { ReleaseSummary } from '@endzone/shared/types/releaseNotes';
import { compareVersions, parseVersionTag } from '@endzone/shared/utils/versionTag';

import { fetchGithubReleases } from './fetchGithubReleases';
import type { CachedReleases } from './types';

const RELEASES_CACHE_MS = 5 * 60_000;
const RELEASES_FAILURE_CACHE_MS = 60_000;

let cached: CachedReleases | null = null;

function newestFirst(releases: ReleaseSummary[]): ReleaseSummary[] {
  const key = (release: ReleaseSummary) => parseVersionTag(`v${release.version}`);
  return [...releases].sort((a, b) => compareVersions(key(b)!, key(a)!));
}

export async function getLatestReleases(now: number = Date.now()): Promise<ReleaseSummary[]> {
  if (cached !== null && now < cached.until) return cached.releases;
  const { releases, failed } = await fetchGithubReleases();
  cached = {
    releases: newestFirst(releases),
    until: now + (failed ? RELEASES_FAILURE_CACHE_MS : RELEASES_CACHE_MS),
  };
  return cached.releases;
}

export function forgetLatestReleases(): void {
  cached = null;
}
