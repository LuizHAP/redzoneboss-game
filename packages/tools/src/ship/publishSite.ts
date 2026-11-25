import { shortSha } from './shortSha';
import type { ShipDeps, Stop, StepResult } from './types';

const OUTPUT_TAIL_LINES = 10;
const RELEASE_NOT_RECORDED = 3;

async function updateCheckout(
  mergeSha: string,
  pullRequest: number,
  deps: ShipDeps
): Promise<Stop | undefined> {
  const head = await deps.git.headSha();
  if (head === mergeSha) return undefined;
  const again = `then yarn ship ${pullRequest} again (the merge is done and is not repeated).`;

  const branch = await deps.git.currentBranch();
  if (branch !== 'main') {
    return {
      step: 'deploy',
      reason: `The checkout is on ${branch}, not main, so it does not hold the merged deploy scripts.`,
      next: `Switch to main and update it (git switch main && git pull --ff-only), ${again}`,
    };
  }
  try {
    await deps.git.fastForwardToMain();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      step: 'deploy',
      reason: `The checkout is behind origin/main and could not be fast-forwarded: ${message}`,
      next: `Update the main checkout (git pull --ff-only), ${again}`,
    };
  }
  const changed = await deps.git.changedFiles(head, mergeSha);
  if (changed.includes('yarn.lock')) {
    return {
      step: 'deploy',
      reason: 'The checkout is now at the merge commit, and the merge changed yarn.lock.',
      next: `Run yarn install, ${again}`,
    };
  }
  return undefined;
}

export async function publishSite(
  mergeSha: string,
  pullRequest: number,
  deps: ShipDeps
): Promise<StepResult<{ commit: string; url: string; version: string | undefined }>> {
  await deps.git.fetchMain();
  const main = await deps.git.mainSha();
  if (main !== mergeSha) {
    return {
      ok: false,
      stop: {
        step: 'deploy',
        reason: `main moved: origin/main is ${shortSha(main)}, not the merge commit ${shortSha(mergeSha)}.`,
        next: 'That commit has its own Supabase and local-ci state; read it, then run yarn deploy:website.',
      },
    };
  }

  const stale = await updateCheckout(mergeSha, pullRequest, deps);
  if (stale) return { ok: false, stop: stale };

  const result = await deps.machine.runDeploy();
  const tail = result.output.trimEnd().split('\n').slice(-OUTPUT_TAIL_LINES).join('\n');
  if (result.exitCode === RELEASE_NOT_RECORDED && result.published !== undefined) {
    return {
      ok: false,
      stop: {
        step: 'release',
        reason: tail,
        next: `yarn release --commit ${mergeSha} --url ${result.published.url}`,
      },
    };
  }
  if (result.exitCode !== 0) {
    return {
      ok: false,
      stop: {
        step: 'deploy',
        reason: `yarn deploy:website stopped:\n${tail}`,
        next: `Fix what it says, then yarn ship ${pullRequest} again (the merge is done and is not repeated).`,
      },
    };
  }
  return {
    ok: true,
    value: {
      commit: result.published?.shortSha ?? shortSha(mergeSha),
      url: result.published?.url ?? 'see the output above',
      version: result.version,
    },
  };
}
