import type { Exec } from '../types';

export function createRunCiLocal(
  exec: Exec,
  root: string
): (sha: string) => Promise<{ exitCode: number }> {
  return async (sha) => {
    const result = await exec('yarn', ['ci:local', sha], { cwd: root, output: 'inherited' });
    return { exitCode: result.exitCode };
  };
}
