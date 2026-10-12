import { findAthlete, indexAthletes } from './athleteIndex';
import { normalizeName } from './normalizeName';
import type { CheckedLeague, CheckedTeam, RealMark, RealMarks } from './types';

function teamMarks(team: CheckedTeam, realMarks: RealMarks): RealMark[] {
  const marks: RealMark[] = [];
  const realNames = realMarks.teams.flatMap((real) => [real.name, `${real.city} ${real.name}`]);
  for (const value of new Set([team.city, team.name, `${team.city} ${team.name}`])) {
    const real = realNames.find((name) => name.toLowerCase() === value.toLowerCase());
    if (real !== undefined) marks.push({ kind: 'teamName', demoValue: value, realValue: real });
  }

  const sameAbbreviation = realMarks.teams.find((real) => real.abbreviation === team.abbreviation);
  if (sameAbbreviation !== undefined) {
    marks.push({
      kind: 'abbreviation',
      demoValue: team.abbreviation,
      realValue: team.abbreviation,
    });
  }

  const stadium = normalizeName(team.stadiumName);
  const realStadium =
    realMarks.stadiumNames.find((name) => normalizeName(name) === stadium) ??
    realMarks.stadiumWords.find((word) => ` ${stadium} `.includes(` ${normalizeName(word)} `));
  if (realStadium !== undefined) {
    marks.push({ kind: 'stadium', demoValue: team.stadiumName, realValue: realStadium });
  }
  return marks;
}

function athleteMarks(playerNames: string[], realMarks: RealMarks): RealMark[] {
  const athletes = indexAthletes(realMarks.athleteNames);
  return playerNames.flatMap((name): RealMark[] => {
    const real = findAthlete(athletes, name);
    return real === undefined ? [] : [{ kind: 'athlete', demoValue: name, realValue: real }];
  });
}

function duplicateMarks(values: string[], key: (value: string) => string): RealMark[] {
  const seen = new Set<string>();
  return values.flatMap((value): RealMark[] => {
    const valueKey = key(value);
    if (!seen.has(valueKey)) {
      seen.add(valueKey);
      return [];
    }
    return [{ kind: 'duplicate', demoValue: value, realValue: value }];
  });
}

export function findRealMarks(demoLeague: CheckedLeague, realMarks: RealMarks): RealMark[] {
  return [
    ...demoLeague.teams.flatMap((team) => teamMarks(team, realMarks)),
    ...athleteMarks(demoLeague.playerNames, realMarks),
    ...duplicateMarks(demoLeague.playerNames, normalizeName),
    ...duplicateMarks(
      demoLeague.teams.map((team) => team.abbreviation),
      (abbreviation) => abbreviation
    ),
  ];
}
