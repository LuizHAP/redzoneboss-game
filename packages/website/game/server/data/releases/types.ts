import type { ReleaseSummary } from '@endzone/shared/types/releaseNotes';

export interface CachedReleases {
  releases: ReleaseSummary[];
  until: number;
}

export interface GithubReleasesRead {
  releases: ReleaseSummary[];
  failed: boolean;
}
