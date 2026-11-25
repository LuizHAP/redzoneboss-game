import { describe, expect, it } from 'vitest';

import type { Exec, ExecResult } from '../types';
import { createFindRunningCiLocal } from './findRunningCiLocal';

function scripted(result: Partial<ExecResult>): { exec: Exec; calls: unknown[][] } {
  const calls: unknown[][] = [];
  const exec: Exec = async (file, args, options) => {
    calls.push([file, args, options]);
    return { exitCode: 0, stdout: '', stderr: '', output: '', ...result };
  };
  return { exec, calls };
}

describe('createFindRunningCiLocal', () => {
  it('returns the first line of pgrep’s output', async () => {
    const { exec, calls } = scripted({
      stdout: '4242 bash scripts/ciLocal.sh abc1234\n4243 bash scripts/ciLocal.sh def5678\n',
    });
    expect(await createFindRunningCiLocal(exec, '/repo')()).toEqual({
      commandLine: '4242 bash scripts/ciLocal.sh abc1234',
    });
    expect(calls).toEqual([
      [
        'pgrep',
        ['-fl', '^([^ ]*/)?bash scripts/ciLocal\\.sh( |$)'],
        { cwd: '/repo', output: 'captured' },
      ],
    ]);
  });

  it('ignores an editor or tail on the script', async () => {
    const { exec } = scripted({
      stdout: '501 vim scripts/ciLocal.sh\n502 tail -f scripts/ciLocal.sh\n',
    });
    expect(await createFindRunningCiLocal(exec, '/repo')()).toBeUndefined();
  });

  it('picks the bash run among other matches', async () => {
    const { exec } = scripted({
      stdout: '501 vim scripts/ciLocal.sh\n4242 bash scripts/ciLocal.sh abc1234\n',
    });
    expect(await createFindRunningCiLocal(exec, '/repo')()).toEqual({
      commandLine: '4242 bash scripts/ciLocal.sh abc1234',
    });
  });

  it('maps exit 1 (no match) to undefined', async () => {
    const { exec } = scripted({ exitCode: 1 });
    expect(await createFindRunningCiLocal(exec, '/repo')()).toBeUndefined();
  });

  it('throws on any other failure', async () => {
    const { exec } = scripted({ exitCode: 2, stderr: 'pgrep: bad option' });
    await expect(createFindRunningCiLocal(exec, '/repo')()).rejects.toThrow('pgrep: bad option');
  });
});
