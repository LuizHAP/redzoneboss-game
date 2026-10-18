import type { NewGame, NewSeason, NewTeamStats } from '@endzone/database/schema/schema';
import { games, seasons, teamStats } from '@endzone/database/schema/schema';
import {
  createRandomGenerator,
  type RandomGeneratorInstance,
} from '@endzone/engine/randomGenerator';
import {
  createNFLSchedule,
  groupTeamsByDivision,
} from '@endzone/league/services/scheduleGenerator/scheduleHelper';
import { v4 as uuidv4 } from 'uuid';

import { insertStatement } from '@/db/referenceData/insertStatement';
import { teamsData } from '@/db/seeds/data/teams';

// The schedule shuffles with Math.random and takes its ids from the crypto source. Drawing both
// from this seed is what makes every export of the same code produce the same games.
export const CURRENT_SEASON_SEED = 20261008;

const CURRENT_SEASON = {
  id: 'season-2026',
  year: 2026,
  name: '2026 NFL Season',
  status: 'regular',
  startDate: '2026-09-07',
  endDate: '2027-02-09',
  currentWeek: 1,
  totalWeeks: 18,
} satisfies NewSeason;

function zeroedStandings(): NewTeamStats[] {
  return teamsData.map((team) => ({
    teamId: team.id,
    seasonId: CURRENT_SEASON.id,
    wins: 0,
    losses: 0,
    ties: 0,
    pointsFor: 0,
    pointsAgainst: 0,
    divisionRank: null,
    conferenceRank: null,
  }));
}

function seededUuid(rng: RandomGeneratorInstance): string {
  return uuidv4({ random: Uint8Array.from({ length: 16 }, () => rng.nextInt(0, 255)) });
}

function scheduleFromSeed(): NewGame[] {
  const rng = createRandomGenerator(CURRENT_SEASON_SEED);
  const original = Math.random;
  Math.random = () => rng.next();
  try {
    const schedule = createNFLSchedule(
      groupTeamsByDivision(teamsData),
      CURRENT_SEASON.id,
      CURRENT_SEASON.startDate
    );
    return schedule.map((game) => ({ ...game, id: seededUuid(rng) }));
  } finally {
    Math.random = original;
  }
}

export function buildCurrentSeasonSql(): string {
  const statements = [
    insertStatement(seasons, [CURRENT_SEASON]),
    insertStatement(teamStats, zeroedStandings()),
    insertStatement(games, scheduleFromSeed()),
  ];
  return `${statements.join('\n--> statement-breakpoint\n')}\n`;
}
