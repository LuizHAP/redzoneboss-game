import { formatReleaseBody } from '@endzone/shared/utils/formatReleaseBody';
import { parseHomeHighlights } from '@endzone/shared/utils/parseHomeHighlights';
import { describe, expect, it } from 'vitest';

import { recordRelease } from './recordRelease';
import { createFakeReleaseDeps } from './testing/fakeReleaseDeps';
import { sha } from './testing/sampleHistory';

const NOW = Date.parse('2026-11-25T14:03:00Z');
const ADDRESS = 'https://redzone-xxxx.vercel.app';
const MARKED_PATH = 'specs/130-x/spec.md';
const LINE =
  '**Home highlight**: Líderes da liga abrem o jogador — Clique em um nome no ranking da liga.';
const BULLET = '- Líderes da liga abrem o jogador — Clique em um nome no ranking da liga.';

const spec = (header: string) =>
  `# Feature Specification: League leaders\n\n**Status**: Draft\n${header}\n## Summary\n\ntext\n`;

interface Commit {
  subject: string;
  adds?: Record<string, string>;
}

function world(commits: Commit[]) {
  return createFakeReleaseDeps({
    history: [
      { sha: sha(1), subject: 'chore: old (#1)' },
      ...commits.map((commit, i) => ({ sha: sha(i + 2), ...commit })),
    ],
    localTags: { 'v1.4.0': { commit: sha(1), time: NOW - 1000 } },
    remoteTags: { 'v1.4.0': sha(1) },
    now: NOW,
  });
}

const plainBody = (changes: { number: number; title: string }[], playerItems: string[]) =>
  formatReleaseBody({
    version: '1.5.0',
    tag: 'v1.5.0',
    previousTag: 'v1.4.0',
    deployedAt: '2026-11-25T14:03:00Z',
    commit: sha(changes.length + 1),
    repository: 'endzone-manager/endzone-simulator',
    address: ADDRESS,
    changes: changes.map(({ number, title }) => ({
      number,
      shortSha: sha(number).slice(0, 7),
      title,
    })),
    earlierHistoryNotCovered: false,
    playerItems,
  });

describe('recordRelease, the home highlights', () => {
  it('writes the section after For players for a change that adds a marked spec', async () => {
    const { deps, releases } = world([
      { subject: 'feat: Leaders (#2)', adds: { [MARKED_PATH]: spec(LINE) } },
    ]);

    await recordRelease(deps, { commit: sha(2), address: ADDRESS });

    const body = releases().get('v1.5.0')!.body;
    expect(body).toContain(
      `## For players\n\n- League leaders\n\n## Home highlights\n\n${BULLET}\n`
    );
    expect(parseHomeHighlights(body)).toEqual([
      {
        headline: 'Líderes da liga abrem o jogador',
        sentence: 'Clique em um nome no ranking da liga.',
      },
    ]);
  });

  it('writes the body it wrote before when no added spec is marked', async () => {
    const { deps, releases } = world([
      { subject: 'fix: Broken (#2)' },
      { subject: 'feat: Plain (#3)', adds: { 'specs/131-y/spec.md': spec('') } },
    ]);

    await recordRelease(deps, { commit: sha(3), address: ADDRESS });

    const body = releases().get('v1.5.0')!.body;
    expect(body).toBe(
      plainBody(
        [
          { number: 2, title: 'fix: Broken' },
          { number: 3, title: 'feat: Plain' },
        ],
        ['League leaders', 'Fixes and improvements']
      )
    );
    expect(body).not.toContain('Home highlights');
  });

  it('creates the missing Release with the section when finishing a tag already on GitHub', async () => {
    const { deps, releases, writes } = createFakeReleaseDeps({
      history: [
        { sha: sha(1), subject: 'chore: old (#1)' },
        { sha: sha(2), subject: 'feat: Leaders (#2)', adds: { [MARKED_PATH]: spec(LINE) } },
      ],
      localTags: { 'v1.4.0': { commit: sha(1) }, 'v1.5.0': { commit: sha(2), time: NOW } },
      remoteTags: { 'v1.4.0': sha(1), 'v1.5.0': sha(2) },
      now: NOW,
    });

    const outcome = await recordRelease(deps, { commit: sha(2), address: ADDRESS });

    expect(outcome).toMatchObject({ kind: 'recorded', completed: true });
    expect(writes()).toEqual(['github.createRelease v1.5.0']);
    expect(releases().get('v1.5.0')!.body).toContain(`## Home highlights\n\n${BULLET}\n`);
  });

  it('never edits an existing Release', async () => {
    const { deps, writes, releases } = createFakeReleaseDeps({
      history: [
        { sha: sha(1), subject: 'chore: old (#1)' },
        { sha: sha(2), subject: 'feat: Leaders (#2)', adds: { [MARKED_PATH]: spec(LINE) } },
      ],
      localTags: { 'v1.4.0': { commit: sha(1) }, 'v1.5.0': { commit: sha(2), time: NOW } },
      remoteTags: { 'v1.4.0': sha(1), 'v1.5.0': sha(2) },
      releases: { 'v1.5.0': { url: 'https://example.test/r', body: 'written by hand' } },
      now: NOW,
    });

    await recordRelease(deps, { commit: sha(2), address: ADDRESS });

    expect(writes()).toEqual([]);
    expect(releases().get('v1.5.0')!.body).toBe('written by hand');
  });

  it('keeps every unmarked kind of change out of the section', async () => {
    const { deps, releases } = world([
      { subject: 'fix: Broken (#2)' },
      {
        subject: 'chore: Tooling (#3)',
        adds: { 'specs/140-t/spec.md': spec('**Player notes**: none') },
      },
      { subject: 'feat: Plain (#4)', adds: { 'specs/141-p/spec.md': spec('') } },
      {
        subject: 'feat: Commented (#5)',
        adds: { 'specs/142-c/spec.md': spec(`<!-- ${LINE} -->`) },
      },
      { subject: 'docs: No spec at all (#6)', adds: {} },
    ]);

    await recordRelease(deps, { commit: sha(6), address: ADDRESS });

    expect(releases().get('v1.5.0')!.body).not.toContain('Home highlights');
  });

  it('keeps a Player notes opt-out spec out of For players and in Home highlights', async () => {
    const { deps, releases } = world([
      {
        subject: 'feat: Tool (#2)',
        adds: { [MARKED_PATH]: spec(`**Player notes**: none\n${LINE}`) },
      },
    ]);

    await recordRelease(deps, { commit: sha(2), address: ADDRESS });

    const body = releases().get('v1.5.0')!.body;
    expect(body).toContain('## For players\n\n- Fixes and improvements\n\n## Home highlights');
    expect(body).toContain(BULLET);
  });

  it('writes two highlighted specs as two bullets in commit order', async () => {
    const { deps, releases } = world([
      {
        subject: 'feat: A (#2)',
        adds: { 'specs/150-a/spec.md': spec('**Home highlight**: Um — Primeiro.') },
      },
      {
        subject: 'feat: B (#3)',
        adds: { 'specs/151-b/spec.md': spec('**Home highlight**: Dois — Segundo.') },
      },
    ]);

    await recordRelease(deps, { commit: sha(3), address: ADDRESS });

    expect(parseHomeHighlights(releases().get('v1.5.0')!.body)).toEqual([
      { headline: 'Um', sentence: 'Primeiro.' },
      { headline: 'Dois', sentence: 'Segundo.' },
    ]);
  });

  it.each([
    ['no separator', 'sem separador', 'no " — " between the headline and the sentence'],
    [
      'a long headline',
      `${'a'.repeat(41)} — Frase.`,
      'the headline has 41 characters, the limit is 40',
    ],
    [
      'a long sentence',
      `Título — ${'b'.repeat(141)}`,
      'the sentence has 141 characters, the limit is 140',
    ],
  ])('names a refused line (%s) and still records the release', async (_name, rest, reason) => {
    const { deps, releases, lines, writes } = world([
      {
        subject: 'feat: Bad (#2)',
        adds: { 'specs/160-bad/spec.md': spec(`**Home highlight**: ${rest}`) },
      },
      { subject: 'feat: Good (#3)', adds: { [MARKED_PATH]: spec(LINE) } },
    ]);

    const outcome = await recordRelease(deps, { commit: sha(3), address: ADDRESS });

    expect(outcome).toMatchObject({ kind: 'recorded', version: 'v1.5.0' });
    expect(lines()).toContain(
      `Release: Home highlight skipped in specs/160-bad/spec.md: ${reason}`
    );
    expect(writes()).toHaveLength(3);
    expect(parseHomeHighlights(releases().get('v1.5.0')!.body)).toHaveLength(1);
  });

  it('writes no section when the only line is refused', async () => {
    const { deps, releases } = world([
      {
        subject: 'feat: Bad (#2)',
        adds: { 'specs/160-bad/spec.md': spec('**Home highlight**: x') },
      },
    ]);

    await recordRelease(deps, { commit: sha(2), address: ADDRESS });

    expect(releases().get('v1.5.0')!.body).not.toContain('Home highlights');
  });

  it('prints nothing about a refused line when the Release already exists', async () => {
    const { deps, lines } = createFakeReleaseDeps({
      history: [
        { sha: sha(1), subject: 'chore: old (#1)' },
        {
          sha: sha(2),
          subject: 'feat: Bad (#2)',
          adds: { 'specs/160-bad/spec.md': spec('**Home highlight**: sem separador') },
        },
      ],
      localTags: { 'v1.4.0': { commit: sha(1) }, 'v1.5.0': { commit: sha(2), time: NOW } },
      remoteTags: { 'v1.4.0': sha(1), 'v1.5.0': sha(2) },
      releases: { 'v1.5.0': { url: 'https://example.test/r', body: 'written by hand' } },
      now: NOW,
    });

    const outcome = await recordRelease(deps, { commit: sha(2), address: ADDRESS });

    expect(outcome).toMatchObject({ kind: 'alreadyReleased' });
    expect(lines().join('\n')).not.toContain('Home highlight skipped');
  });
});
