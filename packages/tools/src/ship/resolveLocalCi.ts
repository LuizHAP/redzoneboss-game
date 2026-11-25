import { LOCAL_CI_POLL_MS, LOCAL_CI_WAIT_LIMIT_MS } from './limits';
import { shortSha } from './shortSha';
import type { LocalCiStatus, PullRequest, ShipDeps, Stop, StepResult } from './types';

function fail(reason: string, next: string): StepResult<never> {
  return { ok: false, stop: { step: 'local-ci', reason, next } satisfies Stop };
}

function headMoved(from: string, to: string, number: number): StepResult<never> {
  return fail(
    `The head moved from ${shortSha(from)} to ${shortSha(to)} while waiting; the green local-ci is for the older head.`,
    `Run yarn ship ${number} again.`
  );
}

function failed(status: LocalCiStatus, short: string, number: number): StepResult<never> {
  return fail(
    `local-ci on ${short} is ${status.state}: ${status.description}.`,
    `Fix the branch, then run yarn ci:local ${short} or yarn ship ${number} again.`
  );
}

async function runCiLocalOnce(
  pullRequest: PullRequest,
  deps: ShipDeps
): Promise<StepResult<undefined>> {
  const { headSha, headBranch, number } = pullRequest;
  const short = shortSha(headSha);
  deps.log(
    `No local-ci on ${short}. Running yarn ci:local ${short}; it takes about 10 to 15 minutes.`
  );
  await deps.git.fetchBranch(headBranch);
  const remote = await deps.git.remoteBranchSha(headBranch);
  if (remote !== headSha) return headMoved(headSha, remote, number);

  const { exitCode } = await deps.machine.runCiLocal(headSha);
  const current = await deps.github.readPullRequest(number);
  if (current !== undefined && current.headSha !== headSha) {
    return headMoved(headSha, current.headSha, number);
  }
  const status = await deps.github.readLocalCi(headSha);
  if (exitCode !== 0) {
    const posted = status?.state === 'failure' || status?.state === 'error';
    return fail(
      `yarn ci:local ${short} failed: ${posted ? status.description : `exit code ${exitCode}`}.`,
      `Fix the failure, then run yarn ship ${number} again. ci:local is not run again by this command.`
    );
  }
  if (status?.state !== 'success') {
    return fail(
      `yarn ci:local ended but local-ci on ${short} is ${status?.state ?? 'none'}.`,
      `Check that the branch is on GitHub, then yarn ship ${number} again.`
    );
  }
  deps.log(`local-ci on ${short} is green.`);
  return { ok: true, value: undefined };
}

export async function resolveLocalCi(
  pullRequest: PullRequest,
  deps: ShipDeps
): Promise<StepResult<undefined>> {
  const { headSha, number } = pullRequest;
  const short = shortSha(headSha);
  const deadline = deps.clock.now() + LOCAL_CI_WAIT_LIMIT_MS;
  let lastState: string | undefined;

  for (;;) {
    const current = await deps.github.readPullRequest(number);
    if (current !== undefined && current.headSha !== headSha) {
      return headMoved(headSha, current.headSha, number);
    }
    const status = await deps.github.readLocalCi(headSha);
    const expired = deps.clock.now() >= deadline;

    if (status !== undefined && status.state !== lastState) {
      deps.log(`local-ci on ${short}: ${status.state}`);
    }
    lastState = status?.state ?? lastState;

    if (status?.state === 'success') {
      deps.log(`local-ci on ${short} is green.`);
      return { ok: true, value: undefined };
    }
    if (status?.state === 'failure' || status?.state === 'error') {
      return failed(status, short, number);
    }
    if (status?.state === 'pending') {
      if (expired) {
        return fail(
          `local-ci on ${short} was still pending after 30 minutes.`,
          `Check the run that posted it, then yarn ship ${number} again.`
        );
      }
      deps.log(`Waiting for local-ci on ${short} (pending; a run takes 10 to 15 minutes).`);
    } else {
      const running = await deps.machine.findRunningCiLocal();
      if (running === undefined) return runCiLocalOnce(pullRequest, deps);
      if (expired) {
        return fail(
          `yarn ci:local stayed busy for 30 minutes: ${running.commandLine}.`,
          `Wait for it to end, then yarn ship ${number} again.`
        );
      }
      deps.log(`Waiting for the yarn ci:local running on this machine: ${running.commandLine}.`);
    }
    await deps.clock.wait(LOCAL_CI_POLL_MS);
  }
}
