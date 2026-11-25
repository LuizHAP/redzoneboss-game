import type { ReleaseDeps, RunCommand } from '../types';
import { commandFailure } from './commandFailure';

export function createGhClient(run: RunCommand, cwd: string): ReleaseDeps['github'] {
  async function gh(args: string[]): Promise<string> {
    const result = await run('gh', args, cwd);
    if (result.code !== 0) commandFailure('gh', args, result);
    return result.stdout;
  }

  return {
    async assertSignedIn() {
      const result = await run(
        'gh',
        ['auth', 'status', '--hostname', 'github.com', '--active'],
        cwd
      );
      if (result.code !== 0) throw new Error('gh is not signed in');
    },
    async repository() {
      return (
        await gh(['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'])
      ).trim();
    },
    async readRelease(tag) {
      const args = ['release', 'view', tag, '--json', 'url,body'];
      const result = await run('gh', args, cwd);
      if (result.code !== 0) {
        if (/release not found/i.test(result.stderr)) return undefined;
        return commandFailure('gh', args, result);
      }
      const { url, body } = JSON.parse(result.stdout) as { url: string; body: string };
      return { url, body };
    },
    async createRelease(tag, body) {
      const out = await gh([
        'release',
        'create',
        tag,
        '--verify-tag',
        '--title',
        tag,
        '--notes',
        body,
      ]);
      return out.trim().split('\n').at(-1) ?? '';
    },
  };
}
