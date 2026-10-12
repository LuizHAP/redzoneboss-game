import type { NamedTeam } from './types';

// A demo league team has no nickname: its name repeats its city.
function isCityOnly(team: NamedTeam): boolean {
  return team.name === team.city;
}

export function teamFullName(team: NamedTeam): string {
  return isCityOnly(team) ? team.city : `${team.city} ${team.name}`;
}

export function teamCityLine(team: NamedTeam): string | null {
  return isCityOnly(team) ? null : team.city;
}

export function teamResultName(team: NamedTeam): string {
  return isCityOnly(team) ? team.city : `the ${team.name}`;
}
