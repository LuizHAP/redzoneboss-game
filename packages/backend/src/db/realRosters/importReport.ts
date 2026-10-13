import type { RealRosters } from './buildRealRosters';
import type { ImportedPlayer } from './types';

// The cap 20261012221242_league_rules_2026.sql sets.
export const SALARY_CAP = 301_100_000;

// Widely recognized players, checked against every import (spec SC-004).
export const STAR_LIST = [
  'Patrick Mahomes',
  'Josh Allen',
  'Lamar Jackson',
  'Joe Burrow',
  "Ja'Marr Chase",
  'Justin Jefferson',
  'Amon-Ra St. Brown',
  'CeeDee Lamb',
  'Bijan Robinson',
  'Jahmyr Gibbs',
  'Christian McCaffrey',
  'Saquon Barkley',
  'Trey McBride',
  'Brock Bowers',
  'Penei Sewell',
  'Tristan Wirfs',
  'Creed Humphrey',
  'Quenton Nelson',
  'T.J. Watt',
  'Aidan Hutchinson',
  'Maxx Crosby',
  'Chris Jones',
  'Jalen Carter',
  'Fred Warner',
  'Roquan Smith',
  'Pat Surtain',
  'Derek Stingley',
  'Kyle Hamilton',
  'Brandon Aubrey',
];

const fullName = (player: ImportedPlayer) => `${player.firstName} ${player.lastName}`;

// Names repeat across the league (two Justin Jeffersons), so the star is the best-rated match.
export function findStar(players: ImportedPlayer[], star: string): ImportedPlayer | undefined {
  return players
    .filter((player) => player.status === 'active' && fullName(player).startsWith(star))
    .sort((a, b) => b.overallRating - a.overallRating)[0];
}

function startersInTopHalf(result: RealRosters): string {
  let starters = 0;
  let inTopHalf = 0;
  for (const position of new Set(result.players.map((player) => player.position))) {
    const group = result.players.filter((player) => player.position === position);
    const ratings = group.map((player) => player.overallRating).sort((a, b) => b - a);
    const half = ratings[Math.floor(ratings.length / 2)] ?? 0;
    for (const player of group) {
      if (player.status !== 'active' || result.depthRanks.get(player.id) !== 1) continue;
      starters++;
      if (player.overallRating >= half) inTopHalf++;
    }
  }
  return `${inTopHalf} of ${starters} depth-chart starters (${((100 * inTopHalf) / starters).toFixed(1)}%)`;
}

function countBy(players: ImportedPlayer[], key: (player: ImportedPlayer) => string) {
  const counts = new Map<string, number>();
  for (const player of players) counts.set(key(player), (counts.get(key(player)) ?? 0) + 1);
  return counts;
}

export function importReport(result: RealRosters): string {
  const { players } = result;
  const perTeam = [...countBy(players, (player) => player.teamId ?? '').values()];
  const payrolls = new Map<string, number>();
  for (const player of players) {
    payrolls.set(player.teamId, (payrolls.get(player.teamId) ?? 0) + player.salary);
  }
  const shares = [...payrolls].map(([team, total]) => [team, total / SALARY_CAP] as const);
  shares.sort((a, b) => a[1] - b[1]);
  const share = ([team, value]: readonly [string, number]) =>
    `${team} ${(100 * value).toFixed(0)}%`;

  return [
    `Source date: ${result.sourceDate.toISOString()}`,
    `Players: ${players.length} on ${perTeam.length} teams, ${Math.min(...perTeam)} to ${Math.max(...perTeam)} each`,
    `By status: ${[...countBy(players, (player) => player.status)].map(([s, n]) => `${s} ${n}`).join(', ')}`,
    `Slot borrows: ${result.borrows.length === 0 ? 'none' : result.borrows.map((b) => `${b.teamId} ${b.playerId} ${b.from}→${b.to}`).join('; ')}`,
    `Top half: ${startersInTopHalf(result)}`,
    `Payroll vs the game's cap: ${shares.map(share).join(', ')}`,
    'Stars:',
    ...STAR_LIST.map((star) => {
      const player = findStar(players, star);
      return `  ${star}: ${player ? `${player.position} ${player.teamId} ${player.overallRating}` : 'not active'}`;
    }),
  ].join('\n');
}
