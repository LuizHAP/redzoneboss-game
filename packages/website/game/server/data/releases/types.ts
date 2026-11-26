import type { HomeHighlight, ReleaseSummary } from '@endzone/shared/types/releaseNotes';

export interface ReleaseHighlights {
  version: string;
  deployedAt: string | undefined;
  highlights: HomeHighlight[];
}

export interface CachedReleases {
  releases: ReleaseSummary[];
  highlights: ReleaseHighlights[];
  until: number;
}

export interface GithubReleasesRead {
  releases: ReleaseSummary[];
  highlights: ReleaseHighlights[];
  failed: boolean;
}
