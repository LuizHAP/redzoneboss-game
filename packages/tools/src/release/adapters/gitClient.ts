import { parseVersionTag } from '@endzone/shared/utils/versionTag';

import type { ReleaseDeps, RunCommand, VersionTag } from '../types';
import { commandFailure } from './commandFailure';

const LOG_FORMAT = '--format=%H%x1f%s%x1f%b%x1e';

export function createGitClient(run: RunCommand, cwd: string): ReleaseDeps['git'] {
  async function git(args: string[]): Promise<string> {
    const result = await run('git', args, cwd);
    if (result.code !== 0) commandFailure('git', args, result);
    return result.stdout;
  }

  return {
    async fetchTags() {
      await git(['fetch', 'origin', '--tags', '--quiet']);
    },
    async versionTags() {
      const out = await git([
        'for-each-ref',
        '--format=%(refname:strip=2)%09%(objectname)%09%(*objectname)',
        'refs/tags',
      ]);
      return out.split('\n').flatMap((line): VersionTag[] => {
        const [name = '', object = '', peeled = ''] = line.split('\t');
        const version = parseVersionTag(name);
        return version === undefined ? [] : [{ name, version, commit: peeled || object }];
      });
    },
    async remoteTagCommits() {
      const out = await git(['ls-remote', '--tags', 'origin', 'refs/tags/v*']);
      const commits = new Map<string, string>();
      for (const line of out.split('\n')) {
        const [sha, ref] = line.split('\t');
        if (sha === undefined || ref === undefined) continue;
        const peeled = ref.endsWith('^{}');
        const name = ref.slice('refs/tags/'.length, peeled ? -3 : undefined);
        if (peeled || !commits.has(name)) commits.set(name, sha);
      }
      return commits;
    },
    async resolveCommit(revision) {
      return (await git(['rev-parse', '--verify', `${revision}^{commit}`])).trim();
    },
    async isAncestor(ancestor, descendant) {
      const args = ['merge-base', '--is-ancestor', ancestor, descendant];
      const result = await run('git', args, cwd);
      if (result.code === 0) return true;
      if (result.code === 1) return false;
      return commandFailure('git', args, result);
    },
    async firstParentChanges(from, to) {
      const out = await git(
        from === undefined
          ? ['log', '-1', LOG_FORMAT, to]
          : ['log', '--first-parent', '--reverse', LOG_FORMAT, `${from}..${to}`]
      );
      return out
        .split('\x1e')
        .map((record) => record.replace(/^\n/, ''))
        .filter((record) => record !== '')
        .map((record) => {
          const [sha = '', subject = '', body = ''] = record.split('\x1f');
          return { sha, subject, body: body.trim() };
        });
    },
    async addedFiles(sha) {
      const out = await git([
        'diff-tree',
        '--no-commit-id',
        '--name-only',
        '-r',
        '--diff-filter=A',
        sha,
      ]);
      return out.split('\n').filter((line) => line !== '');
    },
    async readFileAt(sha, path) {
      const result = await run('git', ['show', `${sha}:${path}`], cwd);
      return result.code === 0 ? result.stdout : undefined;
    },
    async tagTime(tag) {
      const out = (
        await git(['for-each-ref', '--format=%(taggerdate:unix)', `refs/tags/${tag}`])
      ).trim();
      return out === '' ? undefined : Number(out) * 1000;
    },
    async createTag(tag, sha, message) {
      await git(['tag', '-a', tag, sha, '-m', message]);
    },
    async pushTag(tag) {
      await git(['push', 'origin', `refs/tags/${tag}`]);
    },
  };
}
