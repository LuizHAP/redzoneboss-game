import 'server-only';

import { StandingsCalculatorService } from '@endzone/league/domains/standings/standingsCalculatorService';
import { DrizzleGameRepository } from '@endzone/league/repositories/game/drizzleGameRepository';
import { DrizzleSeasonRepository } from '@endzone/league/repositories/season/drizzleSeasonRepository';
import { DrizzleTeamRepository } from '@endzone/league/repositories/team/drizzleTeamRepository';
import { resolveCurrentSeasonId } from '@endzone/league/services/season/resolveCurrentSeasonId';

import type { StandingsByConference, TeamStanding } from './types';
import type { Conference, Division } from '../league/types';

import { getDatabase } from '@game/server/db/database';

const CONFERENCES: Conference[] = ['AFC', 'NFC'];
const DIVISIONS: Division[] = ['North', 'South', 'East', 'West'];

export async function getStandings(): Promise<StandingsByConference | null> {
  const db = getDatabase();
  const seasonId = await resolveCurrentSeasonId(db);
  if (seasonId === null) {
    return null;
  }
  const calculator = new StandingsCalculatorService(
    new DrizzleTeamRepository(db),
    new DrizzleSeasonRepository(db),
    new DrizzleGameRepository(db)
  );
  const standings: StandingsByConference = {
    AFC: { North: [], South: [], East: [], West: [] },
    NFC: { North: [], South: [], East: [], West: [] },
  };
  for (const conference of CONFERENCES) {
    for (const division of DIVISIONS) {
      const divisionStandings = await calculator.calculateDivisionStandings(
        seasonId,
        conference,
        division
      );
      standings[conference][division] = divisionStandings.map(
        (standing): TeamStanding => ({
          teamId: standing.team.id,
          teamName: standing.team.name,
          teamCity: standing.team.city,
          abbreviation: standing.team.abbreviation,
          conference: standing.team.conference,
          division: standing.team.division,
          primaryColor: standing.team.primaryColor,
          secondaryColor: standing.team.secondaryColor,
          logoUrl: standing.team.logoUrl,
          wins: standing.wins,
          losses: standing.losses,
          ties: standing.ties,
          pointsFor: standing.pointsFor,
          pointsAgainst: standing.pointsAgainst,
          divisionRank: standing.divisionRank,
          conferenceRank: 0,
        })
      );
    }
  }
  return standings;
}
