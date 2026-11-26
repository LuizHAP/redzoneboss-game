import { parseHomeHighlight } from './parseHomeHighlight';
import type { Change, ReleaseDeps, SpecHighlights } from './types';

export async function readSpecHighlights(
  deps: ReleaseDeps,
  changes: Change[]
): Promise<SpecHighlights> {
  const result: SpecHighlights = { highlights: [], skipped: [] };
  const seen = new Set<string>();
  for (const change of changes) {
    for (const path of change.addedSpecs) {
      if (seen.has(path)) continue;
      seen.add(path);
      const parsed = parseHomeHighlight((await deps.git.readFileAt(change.sha, path)) ?? '');
      if (parsed.kind === 'highlight') result.highlights.push(parsed.highlight);
      if (parsed.kind === 'invalid') result.skipped.push({ path, reason: parsed.reason });
    }
  }
  return result;
}
