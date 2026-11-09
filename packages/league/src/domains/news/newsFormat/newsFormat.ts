import type { NewsTeam, TeamRecord } from '../types';

export function teamFullName(teams: Map<string, NewsTeam>, id: string): string | null {
  const team = teams.get(id);
  return team ? `${team.city} ${team.name}` : null;
}

export function teamNickname(teams: Map<string, NewsTeam>, id: string): string | null {
  return teams.get(id)?.name ?? null;
}

export function formatRecord({ wins, losses, ties }: TeamRecord): string {
  return ties > 0 ? `${wins}-${losses}-${ties}` : `${wins}-${losses}`;
}

export function gamesPlayed({ wins, losses, ties }: TeamRecord): number {
  return wins + losses + ties;
}

export function winRate(record: TeamRecord): number {
  const played = gamesPlayed(record);
  return played === 0 ? 0 : (record.wins + record.ties / 2) / played;
}
