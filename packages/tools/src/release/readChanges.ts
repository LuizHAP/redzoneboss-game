import { parseCommitSubject } from './parseCommitSubject';
import type { Change, ReleaseDeps } from './types';

const SPEC_PATH = /^specs\/[^/]+\/spec\.md$/;

export async function readChanges(
  deps: ReleaseDeps,
  from: string | undefined,
  to: string
): Promise<Change[]> {
  const commits = await deps.git.firstParentChanges(from, to);
  return Promise.all(
    commits.map(async ({ sha, subject, body }) => {
      const added = await deps.git.addedFiles(sha);
      return {
        sha,
        ...parseCommitSubject(subject, body),
        addedSpecs: added.filter((path) => SPEC_PATH.test(path)),
      };
    })
  );
}
