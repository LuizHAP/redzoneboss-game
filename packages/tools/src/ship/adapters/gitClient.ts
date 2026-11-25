import type { Exec, ShipDeps } from '../types';
import { succeeded } from './commandFailure';

export function createGitClient(exec: Exec, root: string): ShipDeps['git'] {
  async function git(args: string[]): Promise<string> {
    const result = await exec('git', args, { cwd: root, output: 'captured' });
    return succeeded('git', args, result).stdout.trim();
  }

  return {
    async fetchBranch(branch) {
      await git(['fetch', 'origin', branch, '--quiet']);
    },
    remoteBranchSha: (branch) => git(['rev-parse', `origin/${branch}`]),
    async fetchMain() {
      await git(['fetch', 'origin', 'main', '--quiet']);
    },
    mainSha: () => git(['rev-parse', 'origin/main']),
    currentBranch: () => git(['rev-parse', '--abbrev-ref', 'HEAD']),
    headSha: () => git(['rev-parse', 'HEAD']),
    async fastForwardToMain() {
      await git(['merge', '--ff-only', 'origin/main']);
    },
    async changedFiles(from, to) {
      const names = await git(['diff', '--name-only', from, to]);
      return names === '' ? [] : names.split('\n');
    },
  };
}
