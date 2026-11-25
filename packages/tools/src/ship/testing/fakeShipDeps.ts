import type {
  CheckRun,
  DeployResult,
  LocalCiStatus,
  PullRequest,
  RunningCiLocal,
  ShipDeps,
} from '../types';

const READ_LIMIT = 10_000;

export interface FakeWorld {
  signedIn?: boolean;
  vercelLinked?: boolean;
  pullRequest?: PullRequest | null;
  behindBy?: number;
  localCi?: Record<string, LocalCiStatus>;
  supabase?: Record<string, CheckRun>;
  remoteBranchShas?: Record<string, string>;
  mainSha?: string;
  checkoutBranch?: string;
  checkoutSha?: string;
  changedFiles?: string[];
  runningCiLocal?: RunningCiLocal | null;
  onRunCiLocal?: (sha: string, world: FakeWorld) => { exitCode: number };
  deploy?: DeployResult;
  mergeResult?: { mergeCommitSha: string } | { error: string };
  mergeCommitHiddenReads?: number;
  deleteBranchError?: string;
  failures?: Record<string, string>;
  hooks?: Record<string, (count: number, world: FakeWorld) => void>;
}

export interface FakeShipDeps {
  deps: ShipDeps;
  calls: string[];
  logs: string[];
  world: FakeWorld;
  callsTo(name: string): string[];
}

export function createFakeShipDeps(world: FakeWorld): FakeShipDeps {
  const calls: string[] = [];
  const logs: string[] = [];
  const counts = new Map<string, number>();
  let now = 0;
  let hiddenReadsLeft = world.mergeCommitHiddenReads ?? 0;

  function enter(name: string, args: unknown[]): void {
    const count = (counts.get(name) ?? 0) + 1;
    if (count > READ_LIMIT) throw new Error(`too many calls to ${name}`);
    counts.set(name, count);
    calls.push(`${name}(${args.join(',')})`);
    world.hooks?.[name]?.(count, world);
    const failure = world.failures?.[name];
    if (failure !== undefined) throw new Error(failure);
  }

  function need<T>(name: string, value: T | undefined): T {
    if (value === undefined) throw new Error(`unexpected call: ${name}`);
    return value;
  }

  const deps: ShipDeps = {
    github: {
      async assertSignedIn() {
        enter('github.assertSignedIn', []);
        if (!need('github.assertSignedIn', world.signedIn)) throw new Error('not signed in');
      },
      async readPullRequest(number) {
        enter('github.readPullRequest', [number]);
        const pullRequest = need('github.readPullRequest', world.pullRequest);
        if (pullRequest === null) return undefined;
        if (pullRequest.state !== 'MERGED' || pullRequest.mergeCommitSha === undefined) {
          return { ...pullRequest };
        }
        if (hiddenReadsLeft > 0) {
          hiddenReadsLeft -= 1;
          return { ...pullRequest, mergeCommitSha: undefined };
        }
        return { ...pullRequest };
      },
      async commitsBehindBase(base, headSha) {
        enter('github.commitsBehindBase', [base, headSha]);
        return need('github.commitsBehindBase', world.behindBy);
      },
      async readLocalCi(sha) {
        enter('github.readLocalCi', [sha]);
        return need('github.readLocalCi', world.localCi)[sha];
      },
      async mergeSquash(number, headSha) {
        enter('github.mergeSquash', [number, headSha]);
        const result = need('github.mergeSquash', world.mergeResult);
        if ('error' in result) throw new Error(result.error);
        const pullRequest = need('github.mergeSquash', world.pullRequest ?? undefined);
        world.pullRequest = {
          ...pullRequest,
          state: 'MERGED',
          mergeCommitSha: result.mergeCommitSha,
        };
      },
      async deleteRemoteBranch(branch) {
        enter('github.deleteRemoteBranch', [branch]);
        if (world.deleteBranchError !== undefined) throw new Error(world.deleteBranchError);
      },
      async readSupabaseCheck(sha) {
        enter('github.readSupabaseCheck', [sha]);
        return need('github.readSupabaseCheck', world.supabase)[sha];
      },
    },
    git: {
      async fetchBranch(branch) {
        enter('git.fetchBranch', [branch]);
      },
      async remoteBranchSha(branch) {
        enter('git.remoteBranchSha', [branch]);
        return need('git.remoteBranchSha', world.remoteBranchShas)[branch] ?? '';
      },
      async fetchMain() {
        enter('git.fetchMain', []);
      },
      async mainSha() {
        enter('git.mainSha', []);
        return need('git.mainSha', world.mainSha);
      },
      async currentBranch() {
        enter('git.currentBranch', []);
        return world.checkoutBranch ?? 'main';
      },
      async headSha() {
        enter('git.headSha', []);
        return world.checkoutSha ?? need('git.headSha', world.mainSha);
      },
      async fastForwardToMain() {
        enter('git.fastForwardToMain', []);
        world.checkoutSha = need('git.fastForwardToMain', world.mainSha);
      },
      async changedFiles(from, to) {
        enter('git.changedFiles', [from, to]);
        return world.changedFiles ?? [];
      },
    },
    machine: {
      vercelLinked() {
        enter('machine.vercelLinked', []);
        return need('machine.vercelLinked', world.vercelLinked);
      },
      async findRunningCiLocal() {
        enter('machine.findRunningCiLocal', []);
        return need('machine.findRunningCiLocal', world.runningCiLocal) ?? undefined;
      },
      async runCiLocal(sha) {
        enter('machine.runCiLocal', [sha]);
        return need('machine.runCiLocal', world.onRunCiLocal)(sha, world);
      },
      async runDeploy() {
        enter('machine.runDeploy', []);
        return need('machine.runDeploy', world.deploy);
      },
    },
    clock: {
      now: () => now,
      async wait(ms) {
        now += ms;
      },
    },
    log: (line) => logs.push(line),
  };

  return {
    deps,
    calls,
    logs,
    world,
    callsTo: (name) => calls.filter((call) => call.startsWith(`${name}(`)),
  };
}
