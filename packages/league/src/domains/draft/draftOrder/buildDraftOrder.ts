import type { DraftSlot, OrderTeam, PlayoffFinish } from './types';
import type { Random } from '../../offseason/types';

export const DRAFT_ROUNDS = 7;

const FINISH_GROUP: Record<PlayoffFinish, number> = {
  wild_card: 1,
  divisional: 2,
  conference: 3,
  super_bowl: 4,
  champion: 5,
};

export function buildDraftOrder(teams: OrderTeam[], random: Random): DraftSlot[] {
  const draws = new Map(
    [...teams]
      .sort((a, b) => a.teamId.localeCompare(b.teamId))
      .map((team) => [team.teamId, random.next()])
  );
  const group = (team: OrderTeam) => (team.finish === null ? 0 : FINISH_GROUP[team.finish]);
  const ordered = [...teams].sort(
    (a, b) =>
      group(a) - group(b) ||
      a.winPercentage - b.winPercentage ||
      a.strengthOfSchedule - b.strengthOfSchedule ||
      draws.get(a.teamId)! - draws.get(b.teamId)!
  );
  return Array.from({ length: DRAFT_ROUNDS }, (_, roundIndex) =>
    ordered.map((team, index) => ({
      overall: roundIndex * ordered.length + index + 1,
      round: roundIndex + 1,
      pickInRound: index + 1,
      teamId: team.teamId,
    }))
  ).flat();
}
