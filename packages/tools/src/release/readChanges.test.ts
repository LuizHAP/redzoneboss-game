import { describe, expect, it } from 'vitest';

import { readChanges } from './readChanges';
import { createFakeReleaseDeps } from './testing/fakeReleaseDeps';

const sha = (letter: string) => letter.repeat(40);
const SPEC = 'specs/121-release-versioning/spec.md';

const history = [
  { sha: sha('a'), subject: 'chore: before (#1)' },
  {
    sha: sha('b'),
    subject: 'RED-5: Feature (#2)',
    adds: { [SPEC]: '# Feature Specification: F\n', 'src/x.ts': 'x' },
  },
  { sha: sha('c'), subject: 'side commit', firstParent: false },
  { sha: sha('d'), subject: 'fix(league): bug (#3)', body: 'BREAKING CHANGE: yes' },
];

describe('readChanges', () => {
  it('lists the first-parent commits after the tag up to the published one, oldest first', async () => {
    const { deps } = createFakeReleaseDeps({ history });

    const changes = await readChanges(deps, sha('a'), sha('d'));

    expect(changes).toEqual([
      { sha: sha('b'), number: 2, title: 'RED-5: Feature', level: 'minor', addedSpecs: [SPEC] },
      { sha: sha('d'), number: 3, title: 'fix(league): bug', level: 'major', addedSpecs: [] },
    ]);
  });

  it('holds only the published commit with no previous tag', async () => {
    const { deps } = createFakeReleaseDeps({ history });

    const changes = await readChanges(deps, undefined, sha('d'));

    expect(changes.map((change) => change.sha)).toEqual([sha('d')]);
  });

  it('finds the spec a pull request adds even when its title has no RED key', async () => {
    const path = 'specs/108-turnover-on-downs-word/spec.md';
    const { deps } = createFakeReleaseDeps({
      history: [
        { sha: sha('a'), subject: 'chore: before (#1)' },
        {
          sha: sha('b'),
          subject: 'feat(field): a stopped 4th down says it (#108)',
          adds: { [path]: 'x' },
        },
      ],
    });

    const [change] = await readChanges(deps, sha('a'), sha('b'));

    expect(change?.addedSpecs).toEqual([path]);
  });
});
