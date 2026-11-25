import { describe, expect, it } from 'vitest';

import type { Exec, ExecResult } from '../types';
import { createGhClient } from './ghClient';

function scripted(result: Partial<ExecResult> = {}): { exec: Exec; calls: unknown[][] } {
  const calls: unknown[][] = [];
  const exec: Exec = async (file, args, options) => {
    calls.push([file, args, options]);
    return { exitCode: 0, stdout: '', stderr: '', output: '', ...result };
  };
  return { exec, calls };
}

const OPTIONS = { cwd: '/repo', output: 'captured' };

describe('createGhClient', () => {
  it('merges with --squash and --match-head-commit and nothing else', async () => {
    const { exec, calls } = scripted();
    await createGhClient(exec, '/repo').mergeSquash(123, 'abc1234');
    expect(calls).toEqual([
      ['gh', ['pr', 'merge', '123', '--squash', '--match-head-commit', 'abc1234'], OPTIONS],
    ]);
    const args = (calls[0]![1] as string[]).join(' ');
    for (const flag of [
      '--merge',
      '--rebase',
      '--admin',
      '--auto',
      '--delete-branch',
      '--subject',
      '--body',
    ]) {
      expect(args).not.toContain(flag);
    }
  });

  it('throws gh’s message when the merge fails', async () => {
    const { exec } = scripted({ exitCode: 1, stderr: 'Head branch was modified\n' });
    await expect(createGhClient(exec, '/repo').mergeSquash(1, 'a')).rejects.toThrow(
      'Head branch was modified'
    );
  });

  it('reads a pull request into the PullRequest shape', async () => {
    const json = JSON.stringify({
      number: 123,
      state: 'MERGED',
      isDraft: false,
      mergeable: 'UNKNOWN',
      mergeStateStatus: 'UNKNOWN',
      headRefOid: 'abc1234'.padEnd(40, '0'),
      headRefName: 'feature/x',
      baseRefName: 'main',
      isCrossRepository: true,
      mergeCommit: { oid: 'def5678'.padEnd(40, '0') },
    });
    const { exec, calls } = scripted({ stdout: json });
    const pullRequest = await createGhClient(exec, '/repo').readPullRequest(123);
    expect(calls[0]).toEqual([
      'gh',
      [
        'pr',
        'view',
        '123',
        '--json',
        'number,state,isDraft,mergeable,mergeStateStatus,headRefOid,headRefName,baseRefName,isCrossRepository,mergeCommit',
      ],
      OPTIONS,
    ]);
    expect(pullRequest).toEqual({
      number: 123,
      state: 'MERGED',
      isDraft: false,
      mergeable: 'UNKNOWN',
      headSha: 'abc1234'.padEnd(40, '0'),
      headBranch: 'feature/x',
      baseBranch: 'main',
      isFork: true,
      mergeCommitSha: 'def5678'.padEnd(40, '0'),
    });
  });

  it('maps a null merge commit to undefined', async () => {
    const json = JSON.stringify({
      number: 1,
      state: 'OPEN',
      isDraft: false,
      mergeable: 'MERGEABLE',
      headRefOid: 'a',
      headRefName: 'b',
      baseRefName: 'main',
      isCrossRepository: false,
      mergeCommit: null,
    });
    const { exec } = scripted({ stdout: json });
    expect(
      (await createGhClient(exec, '/repo').readPullRequest(1))?.mergeCommitSha
    ).toBeUndefined();
  });

  it('maps "Could not resolve to a pull request" to undefined and throws on other failures', async () => {
    const missing = scripted({
      exitCode: 1,
      stderr: 'GraphQL: Could not resolve to a PullRequest with the number of 9.',
    });
    expect(await createGhClient(missing.exec, '/repo').readPullRequest(9)).toBeUndefined();
    const broken = scripted({ exitCode: 1, stderr: 'HTTP 502' });
    await expect(createGhClient(broken.exec, '/repo').readPullRequest(9)).rejects.toThrow(
      'HTTP 502'
    );
  });

  it('reads local-ci from the commit status endpoint', async () => {
    const { exec, calls } = scripted({
      stdout: '{"state":"failure","description":"Failed at: Run Tests"}\n',
    });
    const status = await createGhClient(exec, '/repo').readLocalCi('abc');
    expect(status).toEqual({ state: 'failure', description: 'Failed at: Run Tests' });
    expect(calls[0]![1]).toEqual([
      'api',
      'repos/{owner}/{repo}/commits/abc/status',
      '--jq',
      '[.statuses[] | select(.context == "local-ci")][0] // empty',
    ]);
  });

  it('returns undefined when there is no local-ci status', async () => {
    const { exec } = scripted({ stdout: '' });
    expect(await createGhClient(exec, '/repo').readLocalCi('abc')).toBeUndefined();
  });

  it('reads the Supabase Preview check run', async () => {
    const { exec, calls } = scripted({ stdout: 'completed\tsuccess\n' });
    const check = await createGhClient(exec, '/repo').readSupabaseCheck('abc');
    expect(check).toEqual({ status: 'completed', conclusion: 'success' });
    expect(calls[0]![1]).toEqual([
      'api',
      'repos/{owner}/{repo}/commits/abc/check-runs?per_page=100',
      '--jq',
      '.check_runs[] | select(.name == "Supabase Preview") | [.status, (.conclusion // "")] | @tsv',
    ]);
  });

  it('reads a check that has not concluded', async () => {
    const { exec } = scripted({ stdout: 'in_progress\t\n' });
    expect(await createGhClient(exec, '/repo').readSupabaseCheck('abc')).toEqual({
      status: 'in_progress',
      conclusion: '',
    });
  });

  it('returns undefined when the check is not reported', async () => {
    const { exec } = scripted({ stdout: '' });
    expect(await createGhClient(exec, '/repo').readSupabaseCheck('abc')).toBeUndefined();
  });

  it('reads how far a head is behind its base', async () => {
    const { exec, calls } = scripted({ stdout: '3\n' });
    expect(await createGhClient(exec, '/repo').commitsBehindBase('main', 'abc')).toBe(3);
    expect(calls[0]![1]).toEqual([
      'api',
      'repos/{owner}/{repo}/compare/main...abc',
      '--jq',
      '.behind_by',
    ]);
  });

  it.each(['', 'null', '-1', '1.5', 'abc'])('throws when behind_by answers %j', async (answer) => {
    const { exec } = scripted({ stdout: answer });
    await expect(createGhClient(exec, '/repo').commitsBehindBase('main', 'abc')).rejects.toThrow(
      'unexpected behind_by answer'
    );
  });

  it('checks the sign-in with gh auth status', async () => {
    const ok = scripted();
    await createGhClient(ok.exec, '/repo').assertSignedIn();
    expect(ok.calls[0]![1]).toEqual(['auth', 'status']);
    const out = scripted({ exitCode: 1 });
    await expect(createGhClient(out.exec, '/repo').assertSignedIn()).rejects.toThrow();
  });

  it('deletes the remote branch through the refs API with the name encoded', async () => {
    const { exec, calls } = scripted();
    await createGhClient(exec, '/repo').deleteRemoteBranch('lpansarini/red 1#x');
    expect(calls).toEqual([
      [
        'gh',
        ['api', '-X', 'DELETE', 'repos/{owner}/{repo}/git/refs/heads/lpansarini/red%201%23x'],
        OPTIONS,
      ],
    ]);
  });
});
