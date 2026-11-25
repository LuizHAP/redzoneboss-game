import { describe, expect, it } from 'vitest';

import type { CommandResult, RunCommand } from '../types';
import { createGhClient } from './ghClient';

function client(answer: (args: string[]) => Partial<CommandResult> = () => ({})) {
  const calls: { file: string; args: string[]; cwd: string }[] = [];
  const run: RunCommand = async (file, args, cwd) => {
    calls.push({ file, args, cwd });
    return { stdout: '', stderr: '', code: 0, ...answer(args) };
  };
  return { gh: createGhClient(run, '/repo'), calls };
}

describe('createGhClient', () => {
  it('checks the sign-in with gh auth status', async () => {
    const ok = client();
    await ok.gh.assertSignedIn();
    expect(ok.calls[0]).toEqual({
      file: 'gh',
      args: ['auth', 'status', '--hostname', 'github.com', '--active'],
      cwd: '/repo',
    });

    const out = client(() => ({ code: 1 }));
    await expect(out.gh.assertSignedIn()).rejects.toThrow('gh is not signed in');
  });

  it('reads the repository name', async () => {
    const { gh, calls } = client(() => ({ stdout: 'endzone-manager/endzone-simulator\n' }));

    expect(await gh.repository()).toBe('endzone-manager/endzone-simulator');
    expect(calls[0]!.args).toEqual([
      'repo',
      'view',
      '--json',
      'nameWithOwner',
      '--jq',
      '.nameWithOwner',
    ]);
  });

  it('reads a release and maps "release not found" to undefined', async () => {
    const found = client(() => ({ stdout: JSON.stringify({ url: 'https://x/r', body: 'b' }) }));
    expect(await found.gh.readRelease('v1.5.0')).toEqual({ url: 'https://x/r', body: 'b' });
    expect(found.calls[0]!.args).toEqual(['release', 'view', 'v1.5.0', '--json', 'url,body']);

    const missing = client(() => ({ code: 1, stderr: 'release not found' }));
    expect(await missing.gh.readRelease('v1.5.0')).toBeUndefined();

    const broken = client(() => ({ code: 1, stderr: 'HTTP 502' }));
    await expect(broken.gh.readRelease('v1.5.0')).rejects.toThrow('HTTP 502');
  });

  it('creates a release that needs the tag on GitHub, with no extra flags, and returns the address', async () => {
    const { gh, calls } = client(() => ({
      stdout: 'noise\nhttps://github.com/o/r/releases/tag/v1.5.0\n',
    }));

    const url = await gh.createRelease('v1.5.0', 'the body');

    expect(calls[0]!.args).toEqual([
      'release',
      'create',
      'v1.5.0',
      '--verify-tag',
      '--title',
      'v1.5.0',
      '--notes',
      'the body',
    ]);
    expect(
      calls[0]!.args.some((arg) =>
        ['--target', '--draft', '--prerelease', '--latest'].includes(arg)
      )
    ).toBe(false);
    expect(url).toBe('https://github.com/o/r/releases/tag/v1.5.0');
  });
});
