import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ADDRESS, createDeployFixture, type DeployFixture } from './fakeBin';

let fixture: DeployFixture;

beforeAll(() => {
  fixture = createDeployFixture();
});
afterAll(() => fixture.cleanup());

const lastLine = (text: string) => text.trim().split('\n').at(-1);

describe('deployWebsite.sh release hook', () => {
  it('records the release once, after the Published line, and exits 0', () => {
    const result = fixture.run();

    expect(result.status).toBe(0);
    expect(fixture.releaseCalls()).toEqual([`release --commit ${fixture.sha} --url ${ADDRESS}`]);
    expect(result.stdout.indexOf('Published')).toBeGreaterThan(-1);
    expect(result.stdout.indexOf('Published')).toBeLessThan(
      result.stdout.indexOf('Released v1.5.0')
    );
  });

  it('exits 3 with the release output last when the release fails', () => {
    const result = fixture.run([], {
      FAKE_RELEASE_EXIT: '1',
      FAKE_RELEASE_OUTPUT: 'release broke',
    });

    expect(result.status).toBe(3);
    expect(lastLine(result.stdout)).toBe('release broke');
    expect(fixture.releaseCalls()).toHaveLength(1);
  });

  it('never records a dry run', () => {
    const result = fixture.run(['--dry-run']);

    expect(result.status).toBe(0);
    expect(fixture.releaseCalls()).toEqual([]);
  });

  it('never records a refused deploy', () => {
    const result = fixture.run([], { FAKE_SUPABASE: 'no' });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Supabase has not reported');
    expect(fixture.releaseCalls()).toEqual([]);
  });

  it('never records a failed upload', () => {
    const result = fixture.run([], { FAKE_DEPLOY_EXIT: '1' });

    expect(result.status).not.toBe(0);
    expect(result.stdout).not.toContain('Published');
    expect(fixture.releaseCalls()).toEqual([]);
  });

  it('never records under GitHub Actions', () => {
    const result = fixture.run([], {
      GITHUB_ACTIONS: 'true',
      VERCEL_TOKEN: 't',
      VERCEL_ORG_ID: 'o',
      VERCEL_PROJECT_ID: 'p',
      GITHUB_OUTPUT: '/dev/null',
      GITHUB_STEP_SUMMARY: '/dev/null',
    });

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Published');
    expect(fixture.releaseCalls()).toEqual([]);
  });

  it('takes the address from the last Vercel URL when the CLI output ends in JSON', () => {
    const output = [
      'building',
      `${ADDRESS}`,
      '{',
      '  "deployment": { "url": "https://redzone-final.vercel.app" }',
      '}',
    ].join('\n');

    const result = fixture.run([], { FAKE_DEPLOY_OUTPUT: output });

    expect(result.status).toBe(0);
    expect(result.stdout).toContain(
      `Published ${fixture.sha.slice(0, 7)}: https://redzone-final.vercel.app`
    );
    expect(fixture.releaseCalls()).toEqual([
      `release --commit ${fixture.sha} --url https://redzone-final.vercel.app`,
    ]);
  });

  it('fails with a clear message and records nothing when the output has no Vercel URL', () => {
    const result = fixture.run([], { FAKE_DEPLOY_OUTPUT: 'building\n{\n}' });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain('no deployment address');
    expect(result.stdout).not.toContain('Published');
    expect(fixture.releaseCalls()).toEqual([]);
  });
});
