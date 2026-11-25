import { describe, expect, it } from 'vitest';

import { planRelease } from './planRelease';
import { createFakeReleaseDeps } from './testing/fakeReleaseDeps';
import { mainHistory, sha } from './testing/sampleHistory';

const history = mainHistory(['chore: a (#1)', 'fix: b (#2)', 'feat: c (#3)', 'fix: d (#4)']);

async function plan(tags: Record<string, number>, commit: number) {
  const { deps } = createFakeReleaseDeps({
    history,
    localTags: Object.fromEntries(
      Object.entries(tags).map(([name, at]) => [name, { commit: sha(at) }])
    ),
  });
  return planRelease(deps, sha(commit), await deps.git.versionTags());
}

describe('planRelease', () => {
  it('picks the highest tag by version, not by name order', async () => {
    const result = await plan({ 'v1.9.0': 1, 'v1.10.0': 3, 'v1.2.0': 1 }, 4);

    expect(result).toMatchObject({ kind: 'new', version: '1.10.1', previous: { name: 'v1.10.0' } });
  });

  it('takes the changes after the previous tag up to the commit and bumps by the largest', async () => {
    const result = await plan({ 'v1.4.0': 1 }, 4);

    expect(result).toMatchObject({ kind: 'new', level: 'minor', version: '1.5.0' });
    expect(result.kind === 'new' && result.changes.map((change) => change.number)).toEqual([
      2, 3, 4,
    ]);
  });

  it('plans an existing release when a tag is on the commit', async () => {
    expect(await plan({ 'v1.4.0': 1, 'v1.4.1': 2 }, 2)).toMatchObject({ kind: 'existing' });
  });

  it('plans covered by the lowest tag on a descendant', async () => {
    const result = await plan({ 'v1.5.0': 4, 'v1.4.5': 3 }, 2);

    expect(result).toMatchObject({ kind: 'covered', by: { name: 'v1.4.5' } });
  });
});
