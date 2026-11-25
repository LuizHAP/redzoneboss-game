import type { Exec, RunningCiLocal } from '../types';
import { succeeded } from './commandFailure';

const PATTERN = '^([^ ]*/)?bash scripts/ciLocal\\.sh( |$)';
const RUN_LINE = /^\d+ ([^ ]*\/)?bash scripts\/ciLocal\.sh( |$)/;

export function createFindRunningCiLocal(
  exec: Exec,
  root: string
): () => Promise<RunningCiLocal | undefined> {
  return async () => {
    const args = ['-fl', PATTERN];
    const result = await exec('pgrep', args, { cwd: root, output: 'captured' });
    if (result.exitCode === 1) return undefined;
    const line = succeeded('pgrep', args, result)
      .stdout.split('\n')
      .map((candidate) => candidate.trim())
      .find((candidate) => RUN_LINE.test(candidate));
    return line === undefined ? undefined : { commandLine: line };
  };
}
