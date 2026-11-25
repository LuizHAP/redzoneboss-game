import { compareVersions } from '@endzone/shared/utils/versionTag';

import { readChanges } from './readChanges';
import type { Plan, ReleaseDeps, ReleaseRecord, VersionTag } from './types';

export async function buildReleaseRecord(
  deps: ReleaseDeps,
  commit: string,
  plan: Extract<Plan, { kind: 'new' | 'existing' }>,
  tags: VersionTag[]
): Promise<ReleaseRecord> {
  if (plan.kind === 'new') {
    return {
      tag: `v${plan.version}`,
      commit,
      previous: plan.previous,
      changes: plan.changes,
      deployedAt: undefined,
      tagExists: false,
    };
  }
  const { tag } = plan;
  const previous = tags
    .filter((other) => compareVersions(other.version, tag.version) < 0)
    .sort((a, b) => compareVersions(a.version, b.version))
    .at(-1);
  return {
    tag: tag.name,
    commit: tag.commit,
    previous,
    changes: await readChanges(deps, previous?.commit, tag.commit),
    deployedAt: await deps.git.tagTime(tag.name),
    tagExists: true,
  };
}
