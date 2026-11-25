import type { CheckRun, Exec, LocalCiStatus, PullRequest, ShipDeps } from '../types';
import { succeeded } from './commandFailure';

const PR_FIELDS =
  'number,state,isDraft,mergeable,mergeStateStatus,headRefOid,headRefName,baseRefName,isCrossRepository,mergeCommit';
const LOCAL_CI_QUERY = '[.statuses[] | select(.context == "local-ci")][0] // empty';
const SUPABASE_QUERY =
  '.check_runs[] | select(.name == "Supabase Preview") | [.status, (.conclusion // "")] | @tsv';

interface RawPullRequest {
  number: number;
  state: PullRequest['state'];
  isDraft: boolean;
  mergeable: PullRequest['mergeable'];
  headRefOid: string;
  headRefName: string;
  baseRefName: string;
  isCrossRepository: boolean;
  mergeCommit: { oid: string } | null;
}

export function createGhClient(exec: Exec, root: string): ShipDeps['github'] {
  async function gh(args: string[]): Promise<string> {
    const result = await exec('gh', args, { cwd: root, output: 'captured' });
    return succeeded('gh', args, result).stdout.trim();
  }

  return {
    async assertSignedIn() {
      await gh(['auth', 'status']);
    },
    async readPullRequest(number) {
      const args = ['pr', 'view', String(number), '--json', PR_FIELDS];
      const result = await exec('gh', args, { cwd: root, output: 'captured' });
      if (result.exitCode !== 0 && /could not resolve to a pull ?request/i.test(result.stderr)) {
        return undefined;
      }
      const raw = JSON.parse(succeeded('gh', args, result).stdout) as RawPullRequest;
      return {
        number: raw.number,
        state: raw.state,
        isDraft: raw.isDraft,
        mergeable: raw.mergeable,
        headSha: raw.headRefOid,
        headBranch: raw.headRefName,
        baseBranch: raw.baseRefName,
        isFork: raw.isCrossRepository,
        mergeCommitSha: raw.mergeCommit?.oid,
      };
    },
    async commitsBehindBase(base, headSha) {
      const answer = await gh([
        'api',
        `repos/{owner}/{repo}/compare/${base}...${headSha}`,
        '--jq',
        '.behind_by',
      ]);
      if (!/^\d+$/.test(answer)) {
        throw new Error(`unexpected behind_by answer: ${JSON.stringify(answer)}`);
      }
      return Number(answer);
    },
    async readLocalCi(sha) {
      const answer = await gh([
        'api',
        `repos/{owner}/{repo}/commits/${sha}/status`,
        '--jq',
        LOCAL_CI_QUERY,
      ]);
      return answer === '' ? undefined : (JSON.parse(answer) as LocalCiStatus);
    },
    async mergeSquash(number, headSha) {
      await gh(['pr', 'merge', String(number), '--squash', '--match-head-commit', headSha]);
    },
    async deleteRemoteBranch(branch) {
      const encoded = branch.split('/').map(encodeURIComponent).join('/');
      await gh(['api', '-X', 'DELETE', `repos/{owner}/{repo}/git/refs/heads/${encoded}`]);
    },
    async readSupabaseCheck(sha): Promise<CheckRun | undefined> {
      const answer = await gh([
        'api',
        `repos/{owner}/{repo}/commits/${sha}/check-runs?per_page=100`,
        '--jq',
        SUPABASE_QUERY,
      ]);
      const first = answer.split('\n')[0];
      if (first === undefined || first === '') return undefined;
      const [status = '', conclusion = ''] = first.split('\t');
      return { status, conclusion };
    },
  };
}
