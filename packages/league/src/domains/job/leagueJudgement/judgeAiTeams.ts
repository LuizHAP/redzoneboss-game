import { replayTeamSeason } from './replayTeamSeason';
import type { AiFiring, RegularResult } from './types';
import { blackMondayVerdict } from '../blackMondayRule/blackMondayRule';

export interface JudgeAiTeamsInput {
  results: RegularResult[];
  ranks: Map<string, number>;
  careerTeamId: string;
}

export function judgeAiTeams({ results, ranks, careerTeamId }: JudgeAiTeamsInput): AiFiring[] {
  const byTeam = new Map<string, RegularResult[]>();
  for (const game of results) {
    for (const teamId of [game.homeTeamId, game.awayTeamId]) {
      byTeam.set(teamId, [...(byTeam.get(teamId) ?? []), game]);
    }
  }
  const firings: AiFiring[] = [];
  for (const teamId of [...byTeam.keys()].sort()) {
    if (teamId === careerTeamId) continue;
    const replay = replayTeamSeason(teamId, byTeam.get(teamId) ?? [], ranks);
    const reason = blackMondayVerdict({
      score: replay.score,
      owner: replay.trust.owner,
      goal: replay.goal,
    });
    if (reason !== null) firings.push({ ...replay, reason });
  }
  return firings;
}
