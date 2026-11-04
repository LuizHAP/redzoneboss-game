import { readNameList } from './readNameList';
import type { RealMarks } from './types';

import { stadiumsData } from '@/db/seeds/data/stadiums';
import { teamsData } from '@/db/seeds/data/teams';

export function readRealMarks(): RealMarks {
  return {
    teams: teamsData.map(({ city, name, abbreviation }) => ({ city, name, abbreviation })),
    stadiumNames: [
      ...stadiumsData.map((stadium) => stadium.name),
      ...readNameList('formerStadiumNames.txt'),
    ],
    stadiumWords: readNameList('formerStadiumNames.txt', 'distinctive words'),
    athleteNames: [...readNameList('athleteNames.txt'), ...readNameList('formerAthleteNames.txt')],
  };
}
