import { teamNeedDetails, type NeedDetail, type NeedPlayer } from '../../draft/teamNeeds/teamNeeds';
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
  return [...new Set(ordered)];
}
