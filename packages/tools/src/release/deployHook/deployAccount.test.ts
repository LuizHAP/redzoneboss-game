import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createDeployFixture, type DeployFixture } from './fakeBin';

let fixture: DeployFixture;

beforeAll(() => {
  fixture = createDeployFixture();
});
afterAll(() => fixture.cleanup());

const siteLogin = () => path.join(fixture.home, '.vercel-pessoal');

describe('deployWebsite.sh Vercel account', () => {
  it('deploys with the site login in ~/.vercel-pessoal when that folder exists', () => {
    mkdirSync(siteLogin());
    try {
      const result = fixture.run();

      expect(result.status).toBe(0);
      expect(fixture.dlxCalls()).toHaveLength(1);
      expect(fixture.dlxCalls()[0]).toContain(`--global-config ${siteLogin()} deploy --prod`);
    } finally {
      rmSync(siteLogin(), { recursive: true, force: true });
    }
  });

  it('takes the folder from REDZONE_VERCEL_CONFIG', () => {
    const other = path.join(fixture.home, 'other-login');
    mkdirSync(other);
    try {
      const result = fixture.run([], { REDZONE_VERCEL_CONFIG: other });

      expect(result.status).toBe(0);
      expect(fixture.dlxCalls()[0]).toContain(`--global-config ${other} deploy --prod`);
    } finally {
      rmSync(other, { recursive: true, force: true });
    }
  });

  it('keeps the machine default login when no such folder exists', () => {
    const result = fixture.run();

    expect(result.status).toBe(0);
    expect(fixture.dlxCalls()[0]).not.toContain('--global-config');
  });

  it('never passes a local login under GitHub Actions', () => {
    mkdirSync(siteLogin());
    try {
      const result = fixture.run([], {
        GITHUB_ACTIONS: 'true',
        VERCEL_TOKEN: 't',
        VERCEL_ORG_ID: 'o',
        VERCEL_PROJECT_ID: 'p',
        GITHUB_OUTPUT: '/dev/null',
        GITHUB_STEP_SUMMARY: '/dev/null',
      });

      expect(result.status).toBe(0);
      expect(fixture.dlxCalls()[0]).not.toContain('--global-config');
      expect(fixture.dlxCalls()[0]).toContain('--token t');
    } finally {
      rmSync(siteLogin(), { recursive: true, force: true });
    }
  });
});
