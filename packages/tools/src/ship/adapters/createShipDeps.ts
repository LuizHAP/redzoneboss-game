import { existsSync } from 'node:fs';
import path from 'node:path';

import type { ShipDeps } from '../types';
import { createFindRunningCiLocal } from './findRunningCiLocal';
import { createGhClient } from './ghClient';
import { createGitClient } from './gitClient';
import { createRunCiLocal } from './runCiLocal';
import { runCommand } from './runCommand';
import { createRunDeploy } from './runDeployScript';

export async function repositoryRoot(): Promise<string> {
  const result = await runCommand('git', ['rev-parse', '--show-toplevel'], {
    cwd: process.cwd(),
    output: 'captured',
  });
  if (result.exitCode !== 0) throw new Error('yarn ship runs inside the repository');
  return result.stdout.trim();
}

export function createShipDeps(root: string): ShipDeps {
  const link = path.join(root, 'packages/website/.vercel/project.json');
  return {
    github: createGhClient(runCommand, root),
    git: createGitClient(runCommand, root),
    machine: {
      vercelLinked: () => existsSync(link),
      findRunningCiLocal: createFindRunningCiLocal(runCommand, root),
      runCiLocal: createRunCiLocal(runCommand, root),
      runDeploy: createRunDeploy(runCommand, root),
    },
    clock: {
      now: () => Date.now(),
      wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    },
    log: (line) => console.log(line),
  };
}
