import { describe, expect, it } from 'vitest';

import type { Exec } from '../types';
import { createGitClient } from './gitClient';

function recordingExec(stdout = ''): { exec: Exec; calls: unknown[][] } {
  const calls: unknown[][] = [];
  const exec: Exec = async (file, args, options) => {
    calls.push([file, args, options]);
    return { exitCode: 0, stdout, stderr: '', output: stdout };
  };
  return { exec, calls };
}

describe('createGitClient', () => {
  it('fetches a branch quietly from the repository root', async () => {
    const { exec, calls } = recordingExec();
    await createGitClient(exec, '/repo').fetchBranch('feature/x');
    expect(calls).toEqual([
      ['git', ['fetch', 'origin', 'feature/x', '--quiet'], { cwd: '/repo', output: 'captured' }],
    ]);
  });

  it('reads the remote branch sha', async () => {
    const { exec, calls } = recordingExec('abc123\n');
    expect(await createGitClient(exec, '/repo').remoteBranchSha('feature/x')).toBe('abc123');
    expect(calls[0]![1]).toEqual(['rev-parse', 'origin/feature/x']);
  });

  it('fetches main and reads its sha', async () => {
    const { exec, calls } = recordingExec('def456\n');
    const git = createGitClient(exec, '/repo');
    await git.fetchMain();
    expect(await git.mainSha()).toBe('def456');
    expect(calls.map((call) => call[1])).toEqual([
      ['fetch', 'origin', 'main', '--quiet'],
      ['rev-parse', 'origin/main'],
    ]);
  });

  it('throws git’s message when a call fails', async () => {
    const exec: Exec = async () => ({
      exitCode: 128,
      stdout: '',
      stderr: 'fatal: no\n',
      output: '',
    });
    await expect(createGitClient(exec, '/repo').fetchMain()).rejects.toThrow('fatal: no');
  });
});
