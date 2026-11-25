import { compareVersions } from '@endzone/shared/utils/versionTag';

import { largestLevel, nextVersion } from './nextVersion';
import { readChanges } from './readChanges';
import type { Plan, ReleaseDeps, VersionTag } from './types';

const byVersion = (a: VersionTag, b: VersionTag) => compareVersions(a.version, b.version);

export async function planRelease(
  deps: ReleaseDeps,
  commit: string,
  tags: VersionTag[]
): Promise<Plan> {
  const sorted = [...tags].sort(byVersion);
  const onCommit = sorted.find((tag) => tag.commit === commit);
  if (onCommit !== undefined) return { kind: 'existing', tag: onCommit };

  const latest = sorted.at(-1);
  if (latest === undefined) return newPlan(deps, commit, undefined, undefined);
  if (await deps.git.isAncestor(latest.commit, commit)) {
    return newPlan(deps, commit, latest, latest.commit);
  }
  for (const tag of sorted) {
    if (await deps.git.isAncestor(commit, tag.commit)) return { kind: 'covered', by: tag };
  }
  return { kind: 'diverged', latest };
}

async function newPlan(
  deps: ReleaseDeps,
  commit: string,
  previous: VersionTag | undefined,
  from: string | undefined
): Promise<Plan> {
  const changes = await readChanges(deps, from, commit);
  const level = largestLevel(changes);
  return { kind: 'new', version: nextVersion(previous?.version, level), level, previous, changes };
}
