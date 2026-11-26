import { buildReleaseRecord } from './buildReleaseRecord';
import { planRelease } from './planRelease';
import { PublishStop, publishRecord } from './publishRecord';
import { readPlayerItems } from './readPlayerItems';
import { readSpecHighlights } from './readSpecHighlights';
import type { NotRecordedStep, Plan, ReleaseDeps, ReleaseOutcome, ReleaseRequest } from './types';

const short = (sha: string) => sha.slice(0, 7);

function progress(plan: Extract<Plan, { kind: 'new' }>): string {
  const count = `${plan.changes.length} ${plan.changes.length === 1 ? 'change' : 'changes'}`;
  return plan.previous === undefined
    ? `Release: no tag yet, starting from 1.0.0 (${plan.level}, ${count})`
    : `Release: ${plan.previous.name} -> v${plan.version} (${plan.level}, ${count})`;
}

export async function recordRelease(
  deps: ReleaseDeps,
  { commit, address }: ReleaseRequest
): Promise<ReleaseOutcome> {
  const finish = `yarn release --commit ${commit}${address === undefined ? '' : ` --url ${address}`}`;
  let version: string | undefined;
  const stop = (step: NotRecordedStep, reason: string, localTagKept?: string): ReleaseOutcome => ({
    kind: 'notRecorded',
    step,
    version,
    reason,
    finish,
    ...(localTagKept === undefined ? {} : { localTagKept }),
  });
  const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

  try {
    await deps.github.assertSignedIn();
  } catch {
    return stop('sign-in', 'gh is not signed in. Run "gh auth login", then the command below.');
  }

  let plan: Plan;
  let tags;
  try {
    deps.log('Release: reading the tags');
    await deps.git.fetchTags();
    tags = await deps.git.versionTags();
  } catch (error) {
    return stop('tags', reason(error));
  }
  try {
    plan = await planRelease(deps, commit, tags);
  } catch (error) {
    return stop('changes', reason(error));
  }

  if (plan.kind === 'covered') {
    return { kind: 'covered', version: plan.by.name, commit };
  }
  if (plan.kind === 'diverged') {
    return stop(
      'history',
      `${plan.latest.name} (${short(plan.latest.commit)}) is not in the history of ${short(commit)}.`
    );
  }

  try {
    const record = await buildReleaseRecord(deps, commit, plan, tags);
    version = record.tag;
    if (plan.kind === 'new') deps.log(progress(plan));
    const items = await readPlayerItems(deps, record.changes);
    const { highlights, skipped } = await readSpecHighlights(deps, record.changes);
    const result = await publishRecord(deps, record, items, address, highlights);
    if (result.kind === 'recorded') {
      for (const { path, reason } of skipped) {
        deps.log(`Release: Home highlight skipped in ${path}: ${reason}`);
      }
    }
    return { ...result, version: record.tag };
  } catch (error) {
    if (error instanceof PublishStop) return stop(error.step, error.message, error.localTagKept);
    return stop('changes', reason(error));
  }
}
