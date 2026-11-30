import { teamFullName } from '../../newsFormat/newsFormat';
import { MIN_STORY_WEEKS } from '../../newsThresholds/newsThresholds';
import type { NewsDraft, WeekInjury, WeekNewsInput } from '../../types';

const PHRASES: Record<WeekInjury['name'], string> = {
  ankle: 'an ankle injury',
  hamstring: 'a hamstring injury',
  concussion: 'a concussion',
  shoulder: 'a shoulder injury',
  knee: 'a knee injury',
  'torn ACL': 'a torn ACL',
};

export function injuryPhrase(name: WeekInjury['name']): string {
  return PHRASES[name];
}

const weeks = (n: number) => `${n} ${n === 1 ? 'week' : 'weeks'}`;

function isStory(injury: WeekInjury, yourTeamId: string | null): boolean {
  const seasonEnding = injury.weeksOut === null;
  const quarterback = injury.position === 'QB';
  if (!injury.starter) return quarterback || seasonEnding;
  return (
    seasonEnding ||
    injury.weeksOut! >= MIN_STORY_WEEKS ||
    quarterback ||
    injury.teamId === yourTeamId
  );
}

export function injuryNews(input: WeekNewsInput): NewsDraft[] {
  return input.injuries.flatMap((injury) => {
    const name = input.players.get(injury.playerId) ?? null;
    const team = teamFullName(input.teams, injury.teamId);
    if (name === null || team === null || !isStory(injury, input.yourTeamId)) return [];
    const seasonEnding = injury.weeksOut === null;
    const out = seasonEnding ? 'out for the season' : `out ${weeks(injury.weeksOut!)}`;
    return [
      {
        type: 'injury',
        importance: seasonEnding || injury.position === 'QB' ? 2 : 1,
        title: `${name} ${out} with ${injuryPhrase(injury.name)}`,
        body: seasonEnding
          ? `${team} ${injury.position}. Out for the season.`
          : `${team} ${injury.position}. Expected back in week ${injury.returnWeek}.`,
        teamIds: [injury.teamId],
        playerIds: [injury.playerId],
        gameId: injury.gameId,
        subject: injury.id,
        factKey: `injury:${injury.id}`,
      } satisfies NewsDraft,
    ];
  });
}
