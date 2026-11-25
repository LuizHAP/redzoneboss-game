import { checkBeforeMerge, recheckBeforeMerge } from './checkBeforeMerge';
import { mergePullRequest, readMergeCommit } from './mergePullRequest';
import { publishSite } from './publishSite';
import { resolveLocalCi } from './resolveLocalCi';
import { shortSha } from './shortSha';
import type { ShipDeps, ShipReport, ShipStep, StepResult, Stop } from './types';
import { waitForSupabaseCheck } from './waitForSupabaseCheck';

const NOT_MERGED = 'not merged';
const NOT_CONFIRMED = 'not confirmed';
const COMMIT_NOT_READ = 'merged (commit not read)';

export async function runShip(pullRequestNumber: number, deps: ShipDeps): Promise<ShipReport> {
  const report: ShipReport = {
    pullRequest: pullRequestNumber,
    mergeCommit: NOT_MERGED,
    outcome: { kind: 'stopped', stop: { step: 'deploy', reason: '', next: '' } },
    resumed: false,
    warnings: [],
  };
  const stopped = (stop: Stop): ShipReport => {
    if (stop.step === 'merge' && report.mergeCommit === NOT_MERGED) {
      report.mergeCommit = stop.afterMerge === true ? COMMIT_NOT_READ : NOT_CONFIRMED;
    }
    return { ...report, outcome: { kind: 'stopped', stop } };
  };

  const attempt = async <T>(
    step: ShipStep,
    run: () => Promise<StepResult<T>>
  ): Promise<StepResult<T>> => {
    try {
      return await run();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { ok: false, stop: unexpectedStop(step, message) };
    }
  };

  const unexpectedStop = (step: ShipStep, message: string): Stop => {
    const n = pullRequestNumber;
    const reason = `Unexpected error: ${message}.`;
    if (report.mergeCommit !== NOT_MERGED && report.mergeCommit !== NOT_CONFIRMED) {
      return {
        step,
        reason,
        next: `Pull request ${n} is already merged (${shortSha(report.mergeCommit)}). Run yarn ship ${n} again; it resumes at the Supabase check.`,
      };
    }
    if (step === 'merge') {
      return {
        step,
        reason,
        next: `The merge call may have gone through. Run yarn ship ${n} again: it checks the pull request's state and resumes or retries safely.`,
      };
    }
    return {
      step,
      reason,
      next: `The merge call was not made. Fix the cause and run yarn ship ${n} again.`,
    };
  };

  deps.log('== 1/5 checks before the merge');
  const checked = await attempt('checks before the merge', () =>
    checkBeforeMerge(pullRequestNumber, deps)
  );
  if (!checked.ok) return stopped(checked.stop);
  const pullRequest = checked.value;

  if (pullRequest.state === 'MERGED') {
    const read = await attempt('checks before the merge', async () => {
      const sha = pullRequest.mergeCommitSha ?? (await readMergeCommit(pullRequestNumber, deps));
      return { ok: true as const, value: sha };
    });
    if (!read.ok) return stopped(read.stop);
    if (read.value === undefined) {
      return stopped({
        step: 'checks before the merge',
        reason: `GitHub did not report the merge commit of pull request ${pullRequestNumber}.`,
        next: `Run yarn ship ${pullRequestNumber} again in a minute.`,
      });
    }
    report.mergeCommit = read.value;
    report.resumed = true;
    deps.log(
      `Pull request ${pullRequestNumber} is already merged (${shortSha(read.value)}); continuing at the Supabase check.`
    );
  } else {
    deps.log('== 2/5 local-ci');
    const localCi = await attempt('local-ci', () => resolveLocalCi(pullRequest, deps));
    if (!localCi.ok) return stopped(localCi.stop);

    const current = await attempt('checks before the merge', () =>
      recheckBeforeMerge(pullRequest, deps)
    );
    if (!current.ok) return stopped(current.stop);

    deps.log('== 3/5 merge');
    const merged = await attempt('merge', () => mergePullRequest(current.value, deps));
    if (!merged.ok) return stopped(merged.stop);
    report.mergeCommit = merged.value.mergeCommitSha;
    report.warnings = merged.value.warnings;
  }

  deps.log('== 4/5 Supabase check');
  const supabase = await attempt('Supabase check', () =>
    waitForSupabaseCheck(report.mergeCommit, pullRequestNumber, deps)
  );
  if (!supabase.ok) return stopped(supabase.stop);

  deps.log('== 5/5 deploy');
  const published = await attempt('deploy', () =>
    publishSite(report.mergeCommit, pullRequestNumber, deps)
  );
  if (!published.ok) return stopped(published.stop);
  return { ...report, outcome: { kind: 'published', ...published.value } };
}
