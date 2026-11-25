import { MERGEABLE_READ_GAP_MS, MERGEABLE_READS } from './limits';
import { shortSha } from './shortSha';
import type { PullRequest, ShipDeps, StepResult } from './types';

const VERCEL_LINK_COMMAND =
  'cd packages/website && yarn dlx vercel@60.1.3 login && yarn dlx vercel@60.1.3 link';

function stop(reason: string, next: string): StepResult<never> {
  return { ok: false, stop: { step: 'checks before the merge', reason, next } };
}

async function readSettledPullRequest(
  number: number,
  deps: ShipDeps
): Promise<PullRequest | undefined> {
  let pullRequest = await deps.github.readPullRequest(number);
  for (let read = 1; read < MERGEABLE_READS && pullRequest?.mergeable === 'UNKNOWN'; read += 1) {
    await deps.clock.wait(MERGEABLE_READ_GAP_MS);
    pullRequest = await deps.github.readPullRequest(number);
  }
  return pullRequest;
}

async function checkOpenPullRequest(
  number: number,
  pullRequest: PullRequest,
  deps: ShipDeps
): Promise<StepResult<PullRequest>> {
  if (pullRequest.isDraft) {
    return stop(`Pull request ${number} is a draft.`, 'Mark it ready for review.');
  }
  if (pullRequest.baseBranch !== 'main') {
    return stop(
      `Pull request ${number} targets ${pullRequest.baseBranch}, not main.`,
      'yarn ship publishes main; retarget the pull request.'
    );
  }
  if (pullRequest.isFork) {
    return stop(
      `Pull request ${number} comes from a fork.`,
      'yarn ship merges branches of this repository only.'
    );
  }
  if (pullRequest.mergeable === 'CONFLICTING') {
    return stop(
      `Pull request ${number} has conflicts with main.`,
      'Update the branch, resolve them, and run yarn ci:local again.'
    );
  }
  if (pullRequest.mergeable === 'UNKNOWN') {
    return stop(
      `GitHub has not yet worked out whether ${number} merges.`,
      `Run yarn ship ${number} again in a minute.`
    );
  }

  const behind = await deps.github.commitsBehindBase(pullRequest.baseBranch, pullRequest.headSha);
  if (behind > 0) {
    const commits = behind === 1 ? '1 commit' : `${behind} commits`;
    return stop(
      `The head ${shortSha(pullRequest.headSha)} is ${commits} behind main. A squash would give main files that differ from the head's, so yarn deploy:website would not accept its local-ci.`,
      'Update the branch and run yarn ci:local again.'
    );
  }
  return { ok: true, value: pullRequest };
}

export async function checkBeforeMerge(
  number: number,
  deps: ShipDeps
): Promise<StepResult<PullRequest>> {
  try {
    await deps.github.assertSignedIn();
  } catch {
    return stop('gh is not signed in.', `Run "gh auth login", then yarn ship ${number} again.`);
  }
  if (!deps.machine.vercelLinked()) {
    return stop("The site's Vercel project is not linked on this machine.", VERCEL_LINK_COMMAND);
  }

  const pullRequest = await readSettledPullRequest(number, deps);
  if (pullRequest === undefined) {
    return stop(`Pull request ${number} was not found in this repository.`, 'Check the number.');
  }
  if (pullRequest.state === 'MERGED') return { ok: true, value: pullRequest };
  if (pullRequest.state === 'CLOSED') {
    return stop(
      `Pull request ${number} is closed and was not merged.`,
      'Reopen it, or open a new one.'
    );
  }
  return checkOpenPullRequest(number, pullRequest, deps);
}

export async function recheckBeforeMerge(
  before: PullRequest,
  deps: ShipDeps
): Promise<StepResult<PullRequest>> {
  const { number } = before;
  const pullRequest = await readSettledPullRequest(number, deps);
  if (pullRequest === undefined) {
    return stop(`Pull request ${number} was not found in this repository.`, 'Check the number.');
  }
  if (pullRequest.state === 'MERGED') {
    return stop(
      `Pull request ${number} was merged while waiting.`,
      `Run yarn ship ${number} again; it resumes at the Supabase check.`
    );
  }
  if (pullRequest.state === 'CLOSED') {
    return stop(
      `Pull request ${number} is closed and was not merged.`,
      'Reopen it, or open a new one.'
    );
  }
  if (pullRequest.headSha !== before.headSha) {
    return stop(
      `The head moved from ${shortSha(before.headSha)} to ${shortSha(pullRequest.headSha)} before the merge; the green local-ci is for the older head.`,
      `Run yarn ship ${number} again.`
    );
  }
  return checkOpenPullRequest(number, pullRequest, deps);
}
