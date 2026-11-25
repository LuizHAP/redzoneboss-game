import { shortSha } from './shortSha';
import type { ShipDeps, StepResult } from './types';

const OUTPUT_TAIL_LINES = 10;
const RELEASE_NOT_RECORDED = 3;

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
