import 'server-only';

import type { ReleaseSummary } from '@endzone/shared/types/releaseNotes';
import { compareVersions, parseVersionTag } from '@endzone/shared/utils/versionTag';

import { fetchGithubReleases } from './fetchGithubReleases';
import type { CachedReleases, ReleaseHighlights } from './types';

const RELEASES_CACHE_MS = 5 * 60_000;
const RELEASES_FAILURE_CACHE_MS = 60_000;

let cached: CachedReleases | null = null;

function newestFirst<T extends { version: string }>(releases: T[]): T[] {
  const key = (release: T) => parseVersionTag(`v${release.version}`);
  return [...releases].sort((a, b) => compareVersions(key(b)!, key(a)!));
}

async function readCached(now: number): Promise<CachedReleases> {
  if (cached !== null && now < cached.until) return cached;
  const { releases, highlights, failed } = await fetchGithubReleases();
  cached = {
    releases: newestFirst(releases),
    highlights: newestFirst(highlights),
    until: now + (failed ? RELEASES_FAILURE_CACHE_MS : RELEASES_CACHE_MS),
  };
  return cached;
}

export async function getLatestReleases(now: number = Date.now()): Promise<ReleaseSummary[]> {
  return (await readCached(now)).releases;
}

export async function getLatestHighlights(now: number = Date.now()): Promise<ReleaseHighlights[]> {
  return (await readCached(now)).highlights;
}

export function forgetLatestReleases(): void {
  cached = null;
}
