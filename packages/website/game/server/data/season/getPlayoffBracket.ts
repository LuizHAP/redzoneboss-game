import 'server-only';

import { games } from '@endzone/database/schema/games';
import { teamStats } from '@endzone/database/schema/seasons';
import { teams } from '@endzone/database/schema/teams';
import { and, eq, isNotNull } from 'drizzle-orm';

import type { PlayoffBracketRead } from './types';
import { teamSummaryColumns, toTeamSummary } from '../league/teamSummary';
import { readScheduleGames } from '../schedule/readScheduleGames';

import { getDatabase } from '@game/server/db/database';

export async function getPlayoffBracket(seasonId: string): Promise<PlayoffBracketRead> {
  const round = (name: 'wild_card' | 'divisional' | 'conference' | 'super_bowl') =>
    readScheduleGames(and(eq(games.seasonId, seasonId), eq(games.playoffRound, name)));
  const [wildCard, divisional, conference, superBowl, seeded] = await Promise.all([
    round('wild_card'),
    round('divisional'),
    round('conference'),
    round('super_bowl'),
    getDatabase()
      .select({ seed: teamStats.playoffSeed, team: teamSummaryColumns })
      .from(teamStats)
      .innerJoin(teams, eq(teams.id, teamStats.teamId))
      .where(and(eq(teamStats.seasonId, seasonId), isNotNull(teamStats.playoffSeed))),
  ]);
  return {
    wildCard,
    divisional,
    conference,
    superBowl,
    seeds: Object.fromEntries(seeded.map((row) => [row.team.id, row.seed!])),
    byes: seeded.filter((row) => row.seed === 1).map((row) => toTeamSummary(row.team)),
  };
}
