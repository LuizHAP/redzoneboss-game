import { STARTING_SLOTS } from './fillStartingSlots';
import type { GamePosition, MappedPlayer, RatedPlayer } from './types';

const FLOOR = 45;

function bestFirst(scores: Map<string, number>) {
  return (a: MappedPlayer, b: MappedPlayer) =>
    (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) || a.id.localeCompare(b.id);
}

// The league's best N at a position get exactly the N ratings the generated roster had there, so
// the starters the engine was tuned on keep their strength; everyone below falls toward the floor.
function ratePosition(players: MappedPlayer[], generated: number[]): number[] {
  const below = Math.min(...generated) - 1;
  const extra = Math.max(players.length - generated.length, 0);
  return players.map((_, index) => {
    if (index < generated.length) return generated[index]!;
    const step = extra === 1 ? 0 : (index - generated.length) / (extra - 1);
    return Math.round(below - (below - FLOOR) * step);
  });
}

function groupOf(position: GamePosition): GamePosition[] {
  return STARTING_SLOTS.find((slot) => slot.positions.includes(position))?.positions ?? [position];
}

function teamGroups(players: RatedPlayer[]): RatedPlayer[][] {
  const groups = new Map<string, RatedPlayer[]>();
  for (const player of players) {
    const key = `${player.teamId}|${groupOf(player.position).join('/')}`;
    groups.set(key, [...(groups.get(key) ?? []), player]);
  }
  return [...groups.values()];
}

// The game starts the best OVR, so the depth chart's starter must hold the group's best rating.
function followDepthChart(group: RatedPlayer[], scores: Map<string, number>): void {
  const charted = group
    .filter((player) => player.status === 'active' && player.depthRank !== null)
    .sort((a, b) => a.depthRank! - b.depthRank! || bestFirst(scores)(a, b));
  const ratings = charted.map((player) => player.overallRating).sort((a, b) => b - a);
  charted.forEach((player, index) => (player.overallRating = ratings[index]!));
}

function markStarters(group: RatedPlayer[], scores: Map<string, number>): void {
  const count =
    STARTING_SLOTS.find((slot) => slot.positions.includes(group[0]!.position))?.count ?? 1;
  const active = group
    .filter((player) => player.status === 'active')
    .sort((a, b) => b.overallRating - a.overallRating || bestFirst(scores)(a, b));
  for (const player of group) {
    const index = active.indexOf(player);
    player.isStarter = index !== -1 && index < count;
    player.depthChartPosition = index === -1 ? null : index + 1;
  }
}

export function assignRatings(
  players: MappedPlayer[],
  scores: Map<string, number>,
  generated: Map<GamePosition, number[]>
): RatedPlayer[] {
  const rated: RatedPlayer[] = [];
  for (const position of new Set(players.map((player) => player.position))) {
    const ranked = players.filter((p) => p.position === position).sort(bestFirst(scores));
    const ratings = ratePosition(ranked, generated.get(position) ?? [FLOOR]);
    ranked.forEach((player, index) =>
      rated.push({
        ...player,
        overallRating: ratings[index]!,
        isStarter: false,
        depthChartPosition: null,
      })
    );
  }
  for (const group of teamGroups(rated)) {
    followDepthChart(group, scores);
    markStarters(group, scores);
  }
  return rated;
}
