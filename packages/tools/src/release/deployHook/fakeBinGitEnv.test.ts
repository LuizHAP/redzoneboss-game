import { execFileSync } from 'node:child_process';

import { afterEach, describe, expect, it } from 'vitest';

import { createDeployFixture } from './fakeBin';

const saved = process.env.GIT_DIR;
afterEach(() => {
  if (saved === undefined) delete process.env.GIT_DIR;
  else process.env.GIT_DIR = saved;
});

describe('the deploy fixture', () => {
  it('builds its own repo when run from a git hook that exported GIT_DIR', () => {
    process.env.GIT_DIR = execFileSync('git', ['rev-parse', '--absolute-git-dir'], {
      encoding: 'utf8',
    }).trim();

    const fixture = createDeployFixture();
    try {
      expect(fixture.sha).toMatch(/^[0-9a-f]{40}$/);
    } finally {
      fixture.cleanup();
    }
  });
});
