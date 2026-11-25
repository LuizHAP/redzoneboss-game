import { describe, expect, it } from 'vitest';

import { recordRelease } from './recordRelease';
import { createFakeReleaseDeps } from './testing/fakeReleaseDeps';
import { mainHistory, sha } from './testing/sampleHistory';

const NOW = Date.parse('2026-11-25T14:03:00Z');
const ADDRESS = 'https://redzone-xxxx.vercel.app';
const FINISH = `yarn release --commit ${sha(3)} --url ${ADDRESS}`;
const history = mainHistory(['chore: a (#1)', 'chore: b (#2)', 'feat: c (#3)']);

function world(extra: Partial<Parameters<typeof createFakeReleaseDeps>[0]> = {}) {
  return createFakeReleaseDeps({
    history,
    localTags: { 'v1.4.0': { commit: sha(1), time: NOW - 1000 } },
    remoteTags: { 'v1.4.0': sha(1) },
    now: NOW,
    ...extra,
  });
}

const request = { commit: sha(3), address: ADDRESS };

describe('recordRelease, failures after the upload', () => {
  it('reports a failed push with the version, no Release call and the finishing command', async () => {
    const { deps, failNext, writes } = world();
    failNext('git.pushTag', 'network down');

    const outcome = await recordRelease(deps, request);

    expect(outcome).toMatchObject({
      kind: 'notRecorded',
      step: 'push',
      version: 'v1.5.0',
      reason: 'network down',
      finish: FINISH,
    });
    expect(writes()).toEqual(['git.createTag v1.5.0', 'git.pushTag v1.5.0']);
  });

  it('reports a failed Release after a pushed tag, and the retry makes only the Release', async () => {
    const { deps, failNext, writes, localTags } = world();
    failNext('github.createRelease', 'HTTP 502');

    const first = await recordRelease(deps, request);
    const retry = await recordRelease(deps, request);

    expect(first).toMatchObject({ kind: 'notRecorded', step: 'release', version: 'v1.5.0' });
    expect(retry).toMatchObject({ kind: 'recorded', version: 'v1.5.0', completed: true });
    expect(writes()).toEqual([
      'git.createTag v1.5.0',
      'git.pushTag v1.5.0',
      'github.createRelease v1.5.0',
      'github.createRelease v1.5.0',
    ]);
    expect([...localTags().keys()].filter((name) => name === 'v1.5.0')).toHaveLength(1);
  });

  it('pushes a local-only tag on the retry', async () => {
    const { deps, writes } = world({
      localTags: {
        'v1.4.0': { commit: sha(1), time: NOW - 1000 },
        'v1.5.0': { commit: sha(3), time: NOW - 500 },
      },
    });

    const outcome = await recordRelease(deps, request);

    expect(outcome).toMatchObject({ kind: 'recorded', version: 'v1.5.0', completed: true });
    expect(writes()).toEqual(['git.pushTag v1.5.0', 'github.createRelease v1.5.0']);
  });

  it('keeps the tag date on a retry', async () => {
    const { deps, releases } = world({
      localTags: {
        'v1.4.0': { commit: sha(1), time: NOW - 1000 },
        'v1.5.0': { commit: sha(3), time: Date.parse('2026-11-24T10:00:00Z') },
      },
      remoteTags: { 'v1.4.0': sha(1), 'v1.5.0': sha(3) },
    });

    await recordRelease(deps, request);

    expect(releases().get('v1.5.0')!.body).toContain('- Deployed: 2026-11-24T10:00:00Z');
  });

  it('stops at a collision when GitHub holds the name on another commit, changing nothing', async () => {
    const { deps, writes } = world({
      lateRemoteTags: { 'v1.5.0': sha(2) },
    });

    const outcome = await recordRelease(deps, request);

    expect(outcome).toMatchObject({
      kind: 'notRecorded',
      step: 'collision',
      version: 'v1.5.0',
      finish: FINISH,
    });
    expect(writes()).toEqual([]);
  });

  it('stops at changes, not tags, when reading the commits or their specs fails', async () => {
    const { deps, failNext, writes } = world({
      history: [
        { sha: sha(1), subject: 'chore: a (#1)' },
        { sha: sha(2), subject: 'chore: b (#2)' },
        {
          sha: sha(3),
          subject: 'feat: c (#3)',
          adds: { 'specs/003-c/spec.md': '# Feature Specification: C\n' },
        },
      ],
    });
    failNext('git.readFileAt', 'fatal: bad object');

    const outcome = await recordRelease(deps, request);

    expect(outcome).toMatchObject({
      kind: 'notRecorded',
      step: 'changes',
      version: 'v1.5.0',
      reason: 'fatal: bad object',
    });
    expect(writes()).toEqual([]);
  });

  it('stops at sign-in with nothing made', async () => {
    const { deps, calls } = world({ signedIn: false });

    const outcome = await recordRelease(deps, request);

    expect(outcome).toMatchObject({ kind: 'notRecorded', step: 'sign-in', version: undefined });
    expect(calls()).toEqual(['github.assertSignedIn']);
  });

  it('stops at tags when the tag fetch fails', async () => {
    const { deps, failNext, writes } = world();
    failNext('git.fetchTags', 'no network');

    const outcome = await recordRelease(deps, request);

    expect(outcome).toMatchObject({ kind: 'notRecorded', step: 'tags', reason: 'no network' });
    expect(writes()).toEqual([]);
  });

  it('stops at history when the highest tag is not an ancestor', async () => {
    const { deps, writes } = world({
      history: [...history, { sha: sha(9), subject: 'other', offMain: true }],
      localTags: { 'v1.4.0': { commit: sha(9) } },
      remoteTags: { 'v1.4.0': sha(9) },
    });

    const outcome = await recordRelease(deps, request);

    expect(outcome).toMatchObject({ kind: 'notRecorded', step: 'history', version: undefined });
    expect(writes()).toEqual([]);
  });

  it('leaves out --url from the finishing command when no address is known', async () => {
    const { deps, failNext } = world();
    failNext('git.pushTag', 'x');

    const outcome = await recordRelease(deps, { commit: sha(3), address: undefined });

    expect(outcome).toMatchObject({ finish: `yarn release --commit ${sha(3)}` });
  });
});
