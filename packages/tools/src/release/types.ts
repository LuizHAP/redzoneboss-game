import type { HomeHighlight, VersionParts } from '@endzone/shared/types/releaseNotes';

export type BumpLevel = 'major' | 'minor' | 'patch';

export interface VersionTag {
  name: string;
  version: VersionParts;
  commit: string;
}

export interface RawCommit {
  sha: string;
  subject: string;
  body: string;
}

export interface Change {
  sha: string;
  number: number | undefined;
  title: string;
  level: BumpLevel;
  addedSpecs: string[];
}

export interface PlayerItems {
  titles: string[];
  fixes: boolean;
}

export type SpecHighlightResult =
  | { kind: 'none' }
  | { kind: 'highlight'; highlight: HomeHighlight }
  | { kind: 'invalid'; reason: string };

export interface SkippedHighlight {
  path: string;
  reason: string;
}

export interface SpecHighlights {
  highlights: HomeHighlight[];
  skipped: SkippedHighlight[];
}

export type Plan =
  | {
      kind: 'new';
      version: string;
      level: BumpLevel;
      previous: VersionTag | undefined;
      changes: Change[];
    }
  | { kind: 'existing'; tag: VersionTag }
  | { kind: 'covered'; by: VersionTag }
  | { kind: 'diverged'; latest: VersionTag };

export type NotRecordedStep =
  | 'sign-in'
  | 'tags'
  | 'history'
  | 'changes'
  | 'collision'
  | 'tag'
  | 'push'
  | 'release';

export type ReleaseOutcome =
  | { kind: 'recorded'; version: string; releaseUrl: string; completed: boolean }
  | { kind: 'alreadyReleased'; version: string; releaseUrl: string }
  | { kind: 'covered'; version: string; commit: string }
  | {
      kind: 'notRecorded';
      step: NotRecordedStep;
      version: string | undefined;
      reason: string;
      finish: string;
      localTagKept?: string;
    };

export interface ReleaseDeps {
  git: {
    fetchTags(): Promise<void>;
    versionTags(): Promise<VersionTag[]>;
    remoteTagCommits(): Promise<Map<string, string>>;
    resolveCommit(revision: string): Promise<string>;
    isAncestor(ancestor: string, descendant: string): Promise<boolean>;
    firstParentChanges(from: string | undefined, to: string): Promise<RawCommit[]>;
    addedFiles(sha: string): Promise<string[]>;
    readFileAt(sha: string, path: string): Promise<string | undefined>;
    tagTime(tag: string): Promise<number | undefined>;
    createTag(tag: string, sha: string, message: string): Promise<void>;
    pushTag(tag: string): Promise<void>;
  };
  github: {
    assertSignedIn(): Promise<void>;
    repository(): Promise<string>;
    readRelease(tag: string): Promise<{ url: string; body: string } | undefined>;
    createRelease(tag: string, body: string): Promise<string>;
  };
  clock: { now(): number };
  log: (line: string) => void;
}

export interface ReleaseRequest {
  commit: string;
  address: string | undefined;
}

export interface ReleaseRecord {
  tag: string;
  commit: string;
  previous: VersionTag | undefined;
  changes: Change[];
  deployedAt: number | undefined;
  tagExists: boolean;
}

export interface ReleaseOutput {
  stdout: string[];
  stderr: string[];
  exitCode: number;
}

export interface CommandResult {
  stdout: string;
  stderr: string;
  code: number;
}

export type RunCommand = (file: string, args: string[], cwd: string) => Promise<CommandResult>;
