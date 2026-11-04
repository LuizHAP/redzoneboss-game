import type { ContractTerms, GamePosition, ImportedPlayer, RatedPlayer } from './types';

export interface BodySize {
  height: number;
  weight: number;
}

function filled(value: string | undefined): string | undefined {
  return value === undefined || value.trim() === '' ? undefined : value;
}

// The full name is how a player is known (Sauce Gardner, Sebastian Joseph-Day, Derek Stingley Jr.);
// the legal first name and a short last name are not.
function nameOf(source: Record<string, string | undefined>): {
  firstName: string;
  lastName: string;
} {
  const full = filled(source.full_name);
  const last = source.last_name ?? '';
  const at = full !== undefined && last !== '' ? full.indexOf(` ${last}`) : -1;
  if (full !== undefined && at > 0) {
    return { firstName: full.slice(0, at), lastName: full.slice(at + 1) };
  }
  return { firstName: filled(source.football_name) ?? source.first_name ?? '', lastName: last };
}

function wholeNumber(value: string | undefined): number | undefined {
  const number = Number(value);
  return value === undefined || value === '' || !Number.isFinite(number) ? undefined : number;
}

function ageOn(birthDate: string | undefined, sourceDate: Date): number | undefined {
  if (birthDate === undefined || birthDate === '') return undefined;
  const born = new Date(`${birthDate}T00:00:00Z`);
  const hadBirthday =
    sourceDate.getUTCMonth() > born.getUTCMonth() ||
    (sourceDate.getUTCMonth() === born.getUTCMonth() &&
      sourceDate.getUTCDate() >= born.getUTCDate());
  return sourceDate.getUTCFullYear() - born.getUTCFullYear() - (hadBirthday ? 0 : 1);
}

export function buildPlayerRow(
  player: RatedPlayer,
  terms: ContractTerms,
  sourceDate: Date,
  medians: Map<GamePosition | string, BodySize>
): ImportedPlayer {
  const { source } = player;
  const experience = wholeNumber(source.years_exp) ?? 0;
  const median = medians.get(player.position);
  return {
    id: player.id,
    ...nameOf(source),
    position: player.position,
    teamId: player.teamId,
    number: wholeNumber(source.jersey_number) ?? 0,
    age: ageOn(source.birth_date, sourceDate) ?? 22 + experience,
    height: wholeNumber(source.height) ?? median?.height ?? 74,
    weight: wholeNumber(source.weight) ?? median?.weight ?? 240,
    college: filled(source.college?.split(';')[0]?.trim()) ?? 'None',
    photoUrl: filled(source.headshot_url) ?? null,
    experience,
    overallRating: player.overallRating,
    salary: terms.salary,
    contractYears: terms.contractYears,
    status: player.status,
    isStarter: player.isStarter,
    depthChartPosition: player.depthChartPosition,
  };
}
