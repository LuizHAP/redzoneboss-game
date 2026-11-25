import type { DeployResult, Exec } from '../types';

const PUBLISHED_LINE = /^Published ([0-9a-f]+): (\S+)\s*$/;
const VERSION_LINE = /^Version: (v\d+\.\d+\.\d+)\s*$/;

export function createRunDeploy(exec: Exec, root: string): () => Promise<DeployResult> {
  return async () => {
    const result = await exec('yarn', ['deploy:website'], { cwd: root, output: 'teed' });
    const lines = result.output.split('\n');
    const match = lines
      .map((line) => PUBLISHED_LINE.exec(line))
      .filter((found) => found !== null)
      .at(-1);
    const version = lines
      .map((line) => VERSION_LINE.exec(line))
      .filter((found) => found !== null)
      .at(-1);
    return {
      exitCode: result.exitCode,
      output: result.output,
      published: match ? { shortSha: match[1]!, url: match[2]! } : undefined,
      version: version?.[1],
    };
  };
}
