import { describe, expect, it } from 'vitest';

import type { Exec } from '../types';
import { createRunDeploy } from './runDeployScript';

function execReturning(output: string, exitCode = 0): { exec: Exec; calls: unknown[][] } {
  const calls: unknown[][] = [];
  const exec: Exec = async (file, args, options) => {
    calls.push([file, args, options]);
    return { exitCode, stdout: output, stderr: '', output };
  };
  return { exec, calls };
}

describe('createRunDeploy', () => {
  it('runs yarn deploy:website with no argument, teed, from the root', async () => {
    const { exec, calls } = execReturning('Published abc1234: https://x.vercel.app\n');
    await createRunDeploy(exec, '/repo')();
    expect(calls).toEqual([['yarn', ['deploy:website'], { cwd: '/repo', output: 'teed' }]]);
  });

  it('parses the last Published line', async () => {
    const { exec } = execReturning(
      'Published 1111111: https://old.vercel.app\nPublished abc1234: https://x.vercel.app\n'
    );
    const result = await createRunDeploy(exec, '/repo')();
    expect(result.exitCode).toBe(0);
    expect(result.published).toEqual({ shortSha: 'abc1234', url: 'https://x.vercel.app' });
  });

  it('parses the last Version line', async () => {
    const { exec } = execReturning(
      'Published abc1234: https://x.vercel.app\nReleased v1.5.0: https://g/r\nVersion: v1.5.0\n'
    );
    expect((await createRunDeploy(exec, '/repo')()).version).toBe('v1.5.0');
  });

  it('leaves version undefined when the release step printed none', async () => {
    const { exec } = execReturning('Published abc1234: https://x.vercel.app\n');
    expect((await createRunDeploy(exec, '/repo')()).version).toBeUndefined();
  });

  it('leaves published undefined when no line is printed', async () => {
    const { exec } = execReturning('done\n');
    expect((await createRunDeploy(exec, '/repo')()).published).toBeUndefined();
  });

  it('returns a non-zero exit with its output', async () => {
    const { exec } = execReturning('Refusing: local-ci is not green\n', 1);
    const result = await createRunDeploy(exec, '/repo')();
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain('Refusing');
  });
});
