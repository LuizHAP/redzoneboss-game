import { teamsData } from '@/db/seeds/data/teams';

const GAME_TEAM_IDS = new Set(teamsData.map((team) => team.id));
const DIFFERENT_CODES: Record<string, string> = { LA: 'team-lar', NE: 'team-nep' };

export function gameTeamId(sourceCode: string): string {
  const id = DIFFERENT_CODES[sourceCode] ?? `team-${sourceCode.toLowerCase()}`;
  if (!GAME_TEAM_IDS.has(id)) throw new Error(`Unknown team code: ${sourceCode}`);
  return id;
}
