import { execFileSync, spawnSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const SCRIPT = path.resolve(__dirname, '../../../../../scripts/deployWebsite.sh');
export const ADDRESS = 'https://redzone-test.vercel.app';

const FAKE_GH = `#!/usr/bin/env bash
[[ "$1" == "api" ]] || { echo "unexpected gh $*" >&2; exit 99; }
case "$2" in
  */status) echo success ;;
  */check-runs*)
    [[ "\${FAKE_SUPABASE:-yes}" == "yes" ]] && printf 'Supabase Preview\\tcompleted\\tsuccess\\n'
    printf 'Build\\tcompleted\\tsuccess\\n' ;;
  */commits/main) echo "$GITHUB_SHA" ;;
  *) echo "unexpected gh api $2" >&2; exit 99 ;;
esac
`;

const FAKE_YARN = `#!/usr/bin/env bash
case "$1" in
  dlx) echo "$*" >> "$FAKE_DLX_LOG"; if [[ -n "\${FAKE_DEPLOY_OUTPUT:-}" ]]; then printf '%s\\n' "$FAKE_DEPLOY_OUTPUT"; else echo "building"; echo "${ADDRESS}"; fi; exit "\${FAKE_DEPLOY_EXIT:-0}" ;;
  release) shift; echo "release $*" >> "$FAKE_LOG"; echo "\${FAKE_RELEASE_OUTPUT:-Released v1.5.0}"; exit "\${FAKE_RELEASE_EXIT:-0}" ;;
  *) echo "unexpected yarn $*" >&2; exit 99 ;;
esac
`;

export interface DeployFixture {
  sha: string;
  run(
    args?: string[],
    env?: Record<string, string>
  ): { status: number | null; stdout: string; stderr: string };
  releaseCalls(): string[];
  dlxCalls(): string[];
  home: string;
  cleanup(): void;
}

// A git hook (the pre-push suite) exports GIT_DIR and friends; inherited, they point the fixture's
// git at the pushing checkout instead of the temp repo.
const envWithoutGit = () =>
  Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));

function git(cwd: string, args: string[]): string {
  return execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], {
    cwd,
    encoding: 'utf8',
    env: envWithoutGit(),
  }).trim();
}

export function createDeployFixture(): DeployFixture {
  const dir = mkdtempSync(path.join(tmpdir(), 'deployHook-'));
  const origin = path.join(dir, 'origin.git');
  const repo = path.join(dir, 'repo');
  const bin = path.join(dir, 'bin');
  const log = path.join(dir, 'release.log');
  const dlxLog = path.join(dir, 'dlx.log');
  mkdirSync(bin);
  mkdirSync(path.join(repo, 'scripts'), { recursive: true });
  mkdirSync(path.join(repo, 'packages/website/.vercel'), { recursive: true });
  git(dir, ['init', '--bare', '-b', 'main', origin]);
  git(repo, ['init', '-b', 'main']);
  writeFileSync(path.join(repo, 'file.txt'), 'site\n');
  git(repo, ['add', 'file.txt']);
  git(repo, ['commit', '-m', 'init']);
  git(repo, ['remote', 'add', 'origin', origin]);
  git(repo, ['push', 'origin', 'main']);
  copyFileSync(SCRIPT, path.join(repo, 'scripts/deployWebsite.sh'));
  writeFileSync(
    path.join(repo, 'packages/website/.vercel/project.json'),
    '{"orgId":"o","projectId":"p"}'
  );
  for (const [name, text] of Object.entries({ gh: FAKE_GH, yarn: FAKE_YARN })) {
    writeFileSync(path.join(bin, name), text);
    chmodSync(path.join(bin, name), 0o755);
  }
  const sha = git(repo, ['rev-parse', 'HEAD']);

  return {
    sha,
    run(args = [], env = {}) {
      writeFileSync(log, '');
      writeFileSync(dlxLog, '');
      const result = spawnSync('bash', ['scripts/deployWebsite.sh', ...args], {
        cwd: repo,
        encoding: 'utf8',
        env: {
          PATH: `${bin}:${process.env.PATH}`,
          HOME: dir,
          FAKE_LOG: log,
          FAKE_DLX_LOG: dlxLog,
          GITHUB_SHA: sha,
          ...env,
        },
      });
      return { status: result.status, stdout: result.stdout, stderr: result.stderr };
    },
    releaseCalls: () =>
      readFileSync(log, 'utf8')
        .split('\n')
        .filter((line) => line !== ''),
    dlxCalls: () =>
      readFileSync(dlxLog, 'utf8')
        .split('\n')
        .filter((line) => line !== ''),
    home: dir,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  };
}
