import 'server-only';

import type { ReleaseSummary } from '@endzone/shared/types/releaseNotes';
import { parseDeployedAt } from '@endzone/shared/utils/parseDeployedAt';
import { parseHomeHighlights } from '@endzone/shared/utils/parseHomeHighlights';
import { parseReleaseBody } from '@endzone/shared/utils/parseReleaseBody';
import { parseVersionTag } from '@endzone/shared/utils/versionTag';

import type { GithubReleasesRead, ReleaseHighlights } from './types';

const DEFAULT_REPOSITORY = 'endzone-manager/endzone-simulator';
const READ_TIMEOUT_MS = 3_000;

interface GithubRelease {
  tag_name?: unknown;
  draft?: unknown;
  body?: unknown;
}

function toSummary({ tag_name, draft, body }: GithubRelease): ReleaseSummary | undefined {
  if (draft === true || typeof tag_name !== 'string' || typeof body !== 'string') return undefined;
  if (parseVersionTag(tag_name) === undefined) return undefined;
  const notes = parseReleaseBody(body);
  return notes === undefined ? undefined : { version: tag_name.slice(1), ...notes };
}

function toHighlights({ tag_name, draft, body }: GithubRelease): ReleaseHighlights | undefined {
  if (draft === true || typeof tag_name !== 'string') return undefined;
  if (parseVersionTag(tag_name) === undefined) return undefined;
  const text = typeof body === 'string' ? body : '';
  return {
    version: tag_name.slice(1),
    deployedAt: parseDeployedAt(text),
    highlights: parseHomeHighlights(text),
  };
}

export async function fetchGithubReleases(
  fetchImpl: typeof fetch = fetch
): Promise<GithubReleasesRead> {
  const token = process.env.GITHUB_RELEASES_TOKEN;
  if (token === undefined || token === '') return { releases: [], highlights: [], failed: true };
  const configured = process.env.GITHUB_RELEASES_REPO;
  const repository =
    configured === undefined || configured === '' ? DEFAULT_REPOSITORY : configured;
  try {
    const response = await fetchImpl(
      `https://api.github.com/repos/${repository}/releases?per_page=30`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'User-Agent': 'redzone-boss-site',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(READ_TIMEOUT_MS),
      }
    );
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) throw new Error('GitHub did not answer with a list');
    const list = payload as GithubRelease[];
    const releases = list.flatMap((release) => toSummary(release) ?? []);
    const highlights = list.flatMap((release) => toHighlights(release) ?? []);
    return { releases, highlights, failed: false };
  } catch (error) {
    console.warn(`[releases] ${error instanceof Error ? error.message : String(error)}`);
    return { releases: [], highlights: [], failed: true };
  }
}
