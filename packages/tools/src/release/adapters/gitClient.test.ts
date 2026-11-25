import { describe, expect, it } from 'vitest';

import type { CommandResult, RunCommand } from '../types';
import { createGitClient } from './gitClient';

const SHA = 'a'.repeat(40);

function client(answer: (args: string[]) => Partial<CommandResult> = () => ({})) {
  const calls: { file: string; args: string[]; cwd: string }[] = [];
  const run: RunCommand = async (file, args, cwd) => {
    calls.push({ file, args, cwd });
    return { stdout: '', stderr: '', code: 0, ...answer(args) };
  };
  return { git: createGitClient(run, '/repo'), calls };
}

describe('createGitClient', () => {
  it('fetches tags without force', async () => {
    const { git, calls } = client();
    await git.fetchTags();
    expect(calls[0]).toEqual({
      file: 'git',
      args: ['fetch', 'origin', '--tags', '--quiet'],
      cwd: '/repo',
    });
  });

  it('reads version tags, using the peeled commit of an annotated tag', async () => {
    const { git, calls } = client(() => ({
      stdout: `v1.4.0\t${'1'.repeat(40)}\t${SHA}\nv1.3.0\t${'2'.repeat(40)}\t\nnightly\t${SHA}\t\n`,
    }));

    const tags = await git.versionTags();

    expect(calls[0]!.args).toEqual([
      'for-each-ref',
      '--format=%(refname:strip=2)%09%(objectname)%09%(*objectname)',
      'refs/tags',
    ]);
    expect(tags.map(({ name, commit }) => [name, commit])).toEqual([
      ['v1.4.0', SHA],
      ['v1.3.0', '2'.repeat(40)],
    ]);
  });

  it('reads the remote tags and lets the peeled line win', async () => {
    const { git, calls } = client(() => ({
      stdout: `${'1'.repeat(40)}\trefs/tags/v1.4.0\n${SHA}\trefs/tags/v1.4.0^{}\n${'2'.repeat(40)}\trefs/tags/v1.3.0\n`,
    }));

    const remote = await git.remoteTagCommits();

    expect(calls[0]!.args).toEqual(['ls-remote', '--tags', 'origin', 'refs/tags/v*']);
    expect([...remote]).toEqual([
      ['v1.4.0', SHA],
      ['v1.3.0', '2'.repeat(40)],
    ]);
  });

  it('resolves a commit and checks ancestry by exit code', async () => {
    const { git, calls } = client((args) => ({
      stdout: `${SHA}\n`,
      code: args[0] === 'merge-base' ? Number(args[2]) : 0,
    }));

    expect(await git.resolveCommit('abc')).toBe(SHA);
    expect(calls[0]!.args).toEqual(['rev-parse', '--verify', 'abc^{commit}']);
    expect(await git.isAncestor('0', 'd')).toBe(true);
    expect(await git.isAncestor('1', 'd')).toBe(false);
    await expect(git.isAncestor('128', 'd')).rejects.toThrow();
    expect(calls[1]!.args).toEqual(['merge-base', '--is-ancestor', '0', 'd']);
  });

  it('reads the log with and without a lower bound', async () => {
    const { git, calls } = client(() => ({
      stdout: `${SHA}\x1ffeat: x (#1)\x1fbody\n\x1e\n${'b'.repeat(40)}\x1ffix: y\x1f\x1e`,
    }));

    const commits = await git.firstParentChanges('from', 'to');
    await git.firstParentChanges(undefined, 'to');

    expect(calls[0]!.args).toEqual([
      'log',
      '--first-parent',
      '--reverse',
      '--format=%H%x1f%s%x1f%b%x1e',
      'from..to',
    ]);
    expect(calls[1]!.args).toEqual(['log', '-1', '--format=%H%x1f%s%x1f%b%x1e', 'to']);
    expect(commits).toEqual([
      { sha: SHA, subject: 'feat: x (#1)', body: 'body' },
      { sha: 'b'.repeat(40), subject: 'fix: y', body: '' },
    ]);
  });

  it('lists added files and maps a missing path to undefined', async () => {
    const { git, calls } = client((args) =>
      args[0] === 'show'
        ? { code: 128, stderr: 'fatal' }
        : { stdout: 'specs/1-a/spec.md\nsrc/x.ts\n' }
    );

    expect(await git.addedFiles(SHA)).toEqual(['specs/1-a/spec.md', 'src/x.ts']);
    expect(calls[0]!.args).toEqual([
      'diff-tree',
      '--no-commit-id',
      '--name-only',
      '-r',
      '--diff-filter=A',
      SHA,
    ]);
    expect(await git.readFileAt(SHA, 'nope.md')).toBeUndefined();
    expect(calls[1]!.args).toEqual(['show', `${SHA}:nope.md`]);
  });

  it('reads the tag date in seconds and returns milliseconds', async () => {
    const { git, calls } = client(() => ({ stdout: '1764079380\n' }));

    expect(await git.tagTime('v1.5.0')).toBe(1764079380000);
    expect(calls[0]!.args).toEqual([
      'for-each-ref',
      '--format=%(taggerdate:unix)',
      'refs/tags/v1.5.0',
    ]);
  });

  it('maps an empty tag date to undefined', async () => {
    const { git } = client(() => ({ stdout: '\n' }));

    expect(await git.tagTime('v1.5.0')).toBeUndefined();
  });

  it('makes an annotated tag and pushes only that ref', async () => {
    const { git, calls } = client();

    await git.createTag('v1.5.0', SHA, 'Release v1.5.0');
    await git.pushTag('v1.5.0');

    expect(calls[0]!.args).toEqual(['tag', '-a', 'v1.5.0', SHA, '-m', 'Release v1.5.0']);
    expect(calls[1]!.args).toEqual(['push', 'origin', 'refs/tags/v1.5.0']);
  });

  it('never passes a force, delete or all-tags flag to a write', async () => {
    const { git, calls } = client(() => ({ stdout: '' }));

    await git.fetchTags();
    await git.versionTags();
    await git.remoteTagCommits();
    await git.createTag('v1.5.0', SHA, 'm');
    await git.pushTag('v1.5.0');

    const forbidden = calls
      .filter(({ args }) => ['push', 'tag'].includes(args[0] ?? ''))
      .flatMap(({ args }) => args)
      .filter((arg) => ['--force', '-f', '--delete', '-d', '--tags'].includes(arg));
    expect(forbidden).toEqual([]);
  });

  it('throws the command output when a call fails', async () => {
    const { git } = client(() => ({ code: 1, stderr: 'fatal: no network\n' }));

    await expect(git.fetchTags()).rejects.toThrow('fatal: no network');
  });
});
