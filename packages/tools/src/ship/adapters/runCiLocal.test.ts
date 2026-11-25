import { describe, expect, it } from 'vitest';

import type { Exec } from '../types';
import { createRunCiLocal } from './runCiLocal';

describe('createRunCiLocal', () => {
  it('runs yarn ci:local <sha> from the root with inherited output and returns the exit code', async () => {
    const calls: unknown[][] = [];
    const exec: Exec = async (file, args, options) => {
      calls.push([file, args, options]);
      return { exitCode: 3, stdout: '', stderr: '', output: '' };
    };
    expect(await createRunCiLocal(exec, '/repo')('abc1234')).toEqual({ exitCode: 3 });
    expect(calls).toEqual([
      ['yarn', ['ci:local', 'abc1234'], { cwd: '/repo', output: 'inherited' }],
    ]);
  });
});
