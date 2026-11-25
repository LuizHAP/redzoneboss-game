import type { ReleaseDeps } from '../types';
import { createGhClient } from './ghClient';
import { createGitClient } from './gitClient';
import { runCommand } from './runCommand';

export function createReleaseDeps(root: string): ReleaseDeps {
  return {
    git: createGitClient(runCommand, root),
    github: createGhClient(runCommand, root),
    clock: { now: () => Date.now() },
    log: (line) => console.log(line),
  };
}
