import { parseSpecHeader } from './parseSpecHeader';
import type { Change, PlayerItems, ReleaseDeps } from './types';

export async function readPlayerItems(deps: ReleaseDeps, changes: Change[]): Promise<PlayerItems> {
  const titles: string[] = [];
  const seen = new Set<string>();
  let fixes = false;
  for (const change of changes) {
    let gaveTitle = false;
    for (const path of change.addedSpecs) {
      if (seen.has(path)) {
        gaveTitle = true;
        continue;
      }
      seen.add(path);
      const text = await deps.git.readFileAt(change.sha, path);
      const { title, optedOut } = parseSpecHeader(text ?? '');
      if (title !== undefined && !optedOut) {
        titles.push(title);
        gaveTitle = true;
      }
    }
    if (!gaveTitle) fixes = true;
  }
  return { titles, fixes };
}
