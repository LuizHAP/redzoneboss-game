import type { BuiltNews } from '../../types';
import type { MarketPlayerFact, MarketTeam } from '../types';

export function playerList(players: MarketPlayerFact[]): string {
  const items = players.map((p) => `${p.name} (${p.position}, ${p.overall})`);
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function yearsPhrase(years: number): string {
  return `${years} ${years === 1 ? 'year' : 'years'}`;
}

export function moreYearsPhrase(years: number): string {
  return `${years} more ${years === 1 ? 'year' : 'years'}`;
}

export function nickname(teams: Map<string, MarketTeam>, id: string): string | null {
  return teams.get(id)?.name ?? null;
}

export function fullName(teams: Map<string, MarketTeam>, id: string): string | null {
  const team = teams.get(id);
  return team ? `${team.city} ${team.name}` : null;
}

export function marketRow(
  seasonId: string,
  week: number,
  subject: string,
  row: Omit<BuiltNews, 'type' | 'gameId' | 'dedupeKey'>
): BuiltNews {
  return {
    type: 'market',
    gameId: null,
    dedupeKey: `${seasonId}:${week}:market:${subject}`,
    ...row,
  };
}
