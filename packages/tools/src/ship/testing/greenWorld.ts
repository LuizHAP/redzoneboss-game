import type { PullRequest } from '../types';
import type { FakeWorld } from './fakeShipDeps';

export const HEAD_SHA = 'abc1234'.padEnd(40, '0');
export const MERGE_SHA = 'def5678'.padEnd(40, '0');
export const OTHER_SHA = '9999999'.padEnd(40, '0');
export const BRANCH = 'lpansarini/red-1-thing';
export const PULL_REQUEST_NUMBER = 123;

export function openPullRequest(overrides: Partial<PullRequest> = {}): PullRequest {
  return {
    number: PULL_REQUEST_NUMBER,
    state: 'OPEN',
    isDraft: false,
    mergeable: 'MERGEABLE',
    headSha: HEAD_SHA,
    headBranch: BRANCH,
    baseBranch: 'main',
    isFork: false,
    mergeCommitSha: undefined,
    ...overrides,
  };
}

export function greenWorld(): FakeWorld {
  return {
    signedIn: true,
    vercelLinked: true,
    pullRequest: openPullRequest(),
    behindBy: 0,
    localCi: { [HEAD_SHA]: { state: 'success', description: 'Passed' } },
    supabase: { [MERGE_SHA]: { status: 'completed', conclusion: 'success' } },
    remoteBranchShas: { [BRANCH]: HEAD_SHA },
    mainSha: MERGE_SHA,
    runningCiLocal: null,
    deploy: {
      exitCode: 0,
      output:
        'Published def5678: https://redzone-xxxx.vercel.app\nReleased v1.5.0: https://github.com/o/r/releases/tag/v1.5.0\nVersion: v1.5.0\n',
      published: { shortSha: 'def5678', url: 'https://redzone-xxxx.vercel.app' },
      version: 'v1.5.0',
    },
    mergeResult: { mergeCommitSha: MERGE_SHA },
  };
}
