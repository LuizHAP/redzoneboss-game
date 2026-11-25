import { MERGE_COMMIT_READ_GAP_MS, MERGE_COMMIT_READS } from './limits';
import type { PullRequest, ShipDeps, StepResult } from './types';

export async function readMergeCommit(number: number, deps: ShipDeps): Promise<string | undefined> {
  for (let read = 1; read <= MERGE_COMMIT_READS; read += 1) {
    const pullRequest = await deps.github.readPullRequest(number);
    if (pullRequest?.mergeCommitSha !== undefined) return pullRequest.mergeCommitSha;
    if (read < MERGE_COMMIT_READS) await deps.clock.wait(MERGE_COMMIT_READ_GAP_MS);
  }
  return undefined;
}

function mergeStop(reason: string, next: string, afterMerge = false): StepResult<never> {
  return {
    ok: false,
    stop: { step: 'merge', reason, next, ...(afterMerge ? { afterMerge: true as const } : {}) },
  };
}

export async function mergePullRequest(
  pullRequest: PullRequest,
  deps: ShipDeps
): Promise<StepResult<{ mergeCommitSha: string; warnings: string[] }>> {
  const { number } = pullRequest;
  try {
    await deps.github.mergeSquash(number, pullRequest.headSha);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return mergeStop(
      `gh could not merge pull request ${number}: ${message}.`,
      `The merge call failed. Run yarn ship ${number} again: it checks the pull request's state and resumes or retries safely.`
    );
  }

  const mergeCommitSha = await readMergeCommit(number, deps);
  if (mergeCommitSha === undefined) {
    return mergeStop(
      `Pull request ${number} was merged, but GitHub did not report its merge commit.`,
      `Run yarn ship ${number} again; it resumes at the Supabase check.`,
      true
    );
  }
  deps.log(`Merged pull request ${number} as ${mergeCommitSha.slice(0, 7)}.`);

  const warnings: string[] = [];
  try {
    await deps.github.deleteRemoteBranch(pullRequest.headBranch);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    warnings.push(
      `Warning: could not delete the remote branch ${pullRequest.headBranch}: ${message}.`
    );
  }
  return { ok: true, value: { mergeCommitSha, warnings } };
}
