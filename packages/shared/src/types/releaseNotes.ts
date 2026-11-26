export interface ChangeLine {
  number: number | undefined;
  shortSha: string;
  title: string;
}

export interface HomeHighlight {
  headline: string;
  sentence: string;
}

export interface ReleaseBodyInput {
  version: string;
  tag: string;
  previousTag: string | undefined;
  deployedAt: string;
  commit: string;
  repository: string;
  address: string | undefined;
  changes: ChangeLine[];
  earlierHistoryNotCovered: boolean;
  playerItems: string[];
  homeHighlights?: HomeHighlight[];
}

export interface ReleaseSummary {
  version: string;
  deployedAt: string;
  items: string[];
}

export interface VersionParts {
  major: number;
  minor: number;
  patch: number;
}
