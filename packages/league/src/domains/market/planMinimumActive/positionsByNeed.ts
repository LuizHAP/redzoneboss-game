import { teamNeedDetails, type NeedDetail, type NeedPlayer } from '../../draft/teamNeeds/teamNeeds';
import { AI_REQUIRED_POSITIONS } from '../marketThresholds/marketThresholds';
import { positionsWeakestFirst } from '../planAiSignings/planAiSignings';

function missing(needs: Map<string, NeedDetail>, count: (detail: NeedDetail) => number): string[] {
  return [...needs]
    .filter(([, detail]) => count(detail) > 0)
    .sort(([a, x], [b, y]) => y.score - x.score || a.localeCompare(b))
    .map(([position]) => position);
}

export function positionsByNeed(active: NeedPlayer[], poolPositions: readonly string[]): string[] {
  const needs = teamNeedDetails(active);
  const overallsByPosition: Record<string, number[]> = {};
  for (const player of active) (overallsByPosition[player.position] ??= []).push(player.overall);
  const ordered = [
    ...missing(needs, (detail) => detail.missingStarters),
    ...missing(needs, (detail) => detail.missingBackups),
    ...positionsWeakestFirst({ overallsByPosition }),
    ...[...poolPositions].sort(),
  ];
  // A second K or P would drain the few free-agent specialists another AI team may need to have one at all.
  const held = new Set<string>(
    AI_REQUIRED_POSITIONS.filter((position) => active.some((p) => p.position === position))
  );
  return [...new Set(ordered)].filter((position) => !held.has(position));
}
