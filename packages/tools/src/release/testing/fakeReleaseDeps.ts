import { parseVersionTag } from '@endzone/shared/utils/versionTag';

import type { ReleaseDeps, VersionTag } from '../types';

interface FakeCommit {
  sha: string;
  subject: string;
  body?: string;
  adds?: Record<string, string>;
  firstParent?: boolean;
  offMain?: boolean;
}

interface FakeWorld {
  history: FakeCommit[];
  localTags?: Record<string, { commit: string; time?: number }>;
  remoteTags?: Record<string, string>;
  lateRemoteTags?: Record<string, string>;
  releases?: Record<string, { url: string; body: string }>;
  signedIn?: boolean;
  repository?: string;
  now?: number;
  unset?: string[];
}

const MAX_CALLS = 10_000;

export function createFakeReleaseDeps(world: FakeWorld) {
  const repository = world.repository ?? 'endzone-manager/endzone-simulator';
  const local = new Map(Object.entries(world.localTags ?? {}));
  const remote = new Map(Object.entries(world.remoteTags ?? {}));
  const releases = new Map(Object.entries(world.releases ?? {}));
  const log: string[] = [];
  const printed: string[] = [];
  const counts = new Map<string, number>();
  const failures = new Map<string, string[]>();
  const index = (sha: string) => world.history.findIndex((commit) => commit.sha === sha);
  const at = (sha: string) => {
    const found = world.history.findIndex((commit) => commit.sha.startsWith(sha));
    if (found === -1) throw new Error(`unknown commit ${sha}`);
    return found;
  };

  function call<A extends unknown[], R>(
    name: string,
    run: (...a: A) => R,
    label?: (...a: A) => string
  ) {
    return async (...a: A): Promise<Awaited<R>> => {
      if (world.unset?.includes(name) === true) throw new Error(`unexpected call: ${name}`);
      const count = (counts.get(name) ?? 0) + 1;
      counts.set(name, count);
      if (count > MAX_CALLS) throw new Error(`${name} called more than ${MAX_CALLS} times`);
      log.push(label === undefined ? name : `${name} ${label(...a)}`);
      const scripted = failures.get(name)?.shift();
      if (scripted !== undefined) throw new Error(scripted);
      return run(...a) as Awaited<R>;
    };
  }

  const versionTag = (name: string, commit: string): VersionTag[] => {
    const version = parseVersionTag(name);
    return version === undefined ? [] : [{ name, version, commit }];
  };

  const deps: ReleaseDeps = {
    git: {
      fetchTags: call('git.fetchTags', () => {
        for (const [name, commit] of remote) {
          const have = local.get(name);
          if (have !== undefined && have.commit !== commit) {
            throw new Error(`${name} would clobber the existing tag`);
          }
          if (have === undefined) local.set(name, { commit });
        }
        for (const [name, commit] of Object.entries(world.lateRemoteTags ?? {}))
          remote.set(name, commit);
      }),
      versionTags: call('git.versionTags', () =>
        [...local].flatMap(([name, { commit }]) => versionTag(name, commit))
      ),
      remoteTagCommits: call('git.remoteTagCommits', () => new Map(remote)),
      resolveCommit: call(
        'git.resolveCommit',
        (revision: string) => world.history[at(revision)]!.sha
      ),
      isAncestor: call(
        'git.isAncestor',
        (a: string, d: string) =>
          a === d ||
          (world.history[index(a)]?.offMain !== true &&
            world.history[index(d)]?.offMain !== true &&
            index(a) < index(d))
      ),
      firstParentChanges: call('git.firstParentChanges', (from: string | undefined, to: string) => {
        const end = index(to);
        const start = from === undefined ? end : index(from) + 1;
        return world.history
          .slice(start, end + 1)
          .filter((commit) => commit.firstParent !== false)
          .map(({ sha, subject, body }) => ({ sha, subject, body: body ?? '' }));
      }),
      addedFiles: call('git.addedFiles', (sha: string) =>
        Object.keys(world.history[index(sha)]?.adds ?? {})
      ),
      readFileAt: call(
        'git.readFileAt',
        (sha: string, path: string) =>
          world.history
            .slice(0, index(sha) + 1)
            .reverse()
            .find((commit) => commit.adds?.[path] !== undefined)?.adds?.[path]
      ),
      tagTime: call('git.tagTime', (tag: string) => local.get(tag)?.time),
      createTag: call(
        'git.createTag',
        (tag: string, sha: string) => {
          local.set(
            tag,
            world.now === undefined ? { commit: sha } : { commit: sha, time: world.now }
          );
        },
        (tag) => tag
      ),
      pushTag: call(
        'git.pushTag',
        (tag: string) => {
          const commit = local.get(tag)?.commit;
          if (commit === undefined) throw new Error(`no local tag ${tag}`);
          if (remote.has(tag) && remote.get(tag) !== commit)
            throw new Error(`${tag} already exists`);
          remote.set(tag, commit);
        },
        (tag) => tag
      ),
    },
    github: {
      assertSignedIn: call('github.assertSignedIn', () => {
        if (world.signedIn === false) throw new Error('gh is not signed in');
      }),
      repository: call('github.repository', () => repository),
      readRelease: call('github.readRelease', (tag: string) => releases.get(tag)),
      createRelease: call(
        'github.createRelease',
        (tag: string, body: string) => {
          if (!remote.has(tag)) throw new Error(`tag ${tag} is not on GitHub`);
          const url = `https://github.com/${repository}/releases/tag/${tag}`;
          releases.set(tag, { url, body });
          return url;
        },
        (tag) => tag
      ),
    },
    clock: { now: () => world.now ?? 0 },
    log: (line) => {
      printed.push(line);
    },
  };

  return {
    deps,
    calls: () => [...log],
    lines: () => [...printed],
    writes: () =>
      log.filter((line) => /^(git\.createTag|git\.pushTag|github\.createRelease) /.test(line)),
    failNext: (name: string, message: string) =>
      failures.set(name, [...(failures.get(name) ?? []), message]),
    localTags: () => new Map([...local].map(([name, { commit }]) => [name, commit])),
    remoteTags: () => new Map(remote),
    releases: () => new Map(releases),
  };
}
