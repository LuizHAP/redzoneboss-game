export interface PullRequest {
  number: number;
  state: 'OPEN' | 'CLOSED' | 'MERGED';
  isDraft: boolean;
  mergeable: 'MERGEABLE' | 'CONFLICTING' | 'UNKNOWN';
  headSha: string;
  headBranch: string;
  baseBranch: string;
  isFork: boolean;
  mergeCommitSha: string | undefined;
}

export interface LocalCiStatus {
  state: 'pending' | 'success' | 'failure' | 'error';
  description: string;
}

export interface CheckRun {
  status: string;
  conclusion: string;
}

export interface RunningCiLocal {
  commandLine: string;
}

export interface DeployResult {
  exitCode: number;
  output: string;
  published: { shortSha: string; url: string } | undefined;
  version: string | undefined;
}

export type ShipStep =
  | 'checks before the merge'
  | 'local-ci'
  | 'merge'
  | 'Supabase check'
  | 'deploy'
  | 'release';

export interface Stop {
  step: ShipStep;
  reason: string;
  next: string;
  afterMerge?: true;
}

export type StepResult<T> = { ok: true; value: T } | { ok: false; stop: Stop };

export interface ShipReport {
  pullRequest: number;
  mergeCommit: string;
  outcome:
    | { kind: 'published'; commit: string; url: string; version: string | undefined }
    | { kind: 'stopped'; stop: Stop };
  resumed: boolean;
  warnings: string[];
}

export interface ShipDeps {
  github: {
    assertSignedIn(): Promise<void>;
    readPullRequest(number: number): Promise<PullRequest | undefined>;
    commitsBehindBase(base: string, headSha: string): Promise<number>;
    readLocalCi(sha: string): Promise<LocalCiStatus | undefined>;
    mergeSquash(number: number, headSha: string): Promise<void>;
    deleteRemoteBranch(branch: string): Promise<void>;
    readSupabaseCheck(sha: string): Promise<CheckRun | undefined>;
  };
  git: {
    fetchBranch(branch: string): Promise<void>;
    remoteBranchSha(branch: string): Promise<string>;
    fetchMain(): Promise<void>;
    mainSha(): Promise<string>;
    currentBranch(): Promise<string>;
    headSha(): Promise<string>;
    fastForwardToMain(): Promise<void>;
    changedFiles(from: string, to: string): Promise<string[]>;
  };
  machine: {
    vercelLinked(): boolean;
    findRunningCiLocal(): Promise<RunningCiLocal | undefined>;
    runCiLocal(sha: string): Promise<{ exitCode: number }>;
    runDeploy(): Promise<DeployResult>;
  };
  clock: {
    now(): number;
    wait(ms: number): Promise<void>;
  };
  log: (line: string) => void;
}

export interface ExecOptions {
  cwd: string;
  output: 'captured' | 'inherited' | 'teed';
}

export interface ExecResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  output: string;
}

export type Exec = (file: string, args: string[], options: ExecOptions) => Promise<ExecResult>;
