import { v4 as uuidv4 } from 'uuid';

import type { NewGame } from '@/db/schema/games';
import type { TeamsByDivision } from './types';

/**
 * Group teams by conference and division
 */
export function groupTeamsByDivision(
  teams: Array<{ id: string; abbreviation: string; conference: string; division: string; stadiumId: string }>
): TeamsByDivision {
  const grouped: TeamsByDivision = {
    AFC: { North: [], South: [], East: [], West: [] },
    NFC: { North: [], South: [], East: [], West: [] },
  };

  for (const team of teams) {
    const conf = team.conference as 'AFC' | 'NFC';
    const div = team.division as 'North' | 'South' | 'East' | 'West';
    grouped[conf][div].push(team);
  }

  return grouped;
}

/**
 * Generate NFL-style schedule games (272 games total)
 * Follows NFL scheduling rules for 32 teams over 17 weeks
 */
export function createNFLSchedule(
  teamsByDivision: TeamsByDivision,
  seasonId: string,
  startDate?: string
): NewGame[] {
  const generatedGames: NewGame[] = [];
  const matchups = new Set<string>();
  const teamGamesCount: Record<string, number> = {};
  const teamHomeGames: Record<string, number> = {};
  const teamWeekSchedule: Record<string, Set<number>> = {};

  // Initialize counters for all teams
  for (const conf of ['AFC', 'NFC'] as const) {
    for (const div of ['North', 'South', 'East', 'West'] as const) {
      for (const team of teamsByDivision[conf][div]) {
        teamGamesCount[team.id] = 0;
        teamHomeGames[team.id] = 0;
        teamWeekSchedule[team.id] = new Set();
      }
    }
  }

  /**
   * Helper to create a game if teams are available
   */
  const createGame = (
    homeTeam: { id: string; abbreviation: string; stadiumId: string },
    awayTeam: { id: string; abbreviation: string },
    week: number
  ): boolean => {
    const matchupKey = [homeTeam.id, awayTeam.id].sort().join('-');
    if (matchups.has(matchupKey)) return false;

    const homeCount = teamGamesCount[homeTeam.id] ?? 0;
    const awayCount = teamGamesCount[awayTeam.id] ?? 0;
    if (homeCount >= 16 || awayCount >= 16) return false;

    const homeWeeks = teamWeekSchedule[homeTeam.id];
    const awayWeeks = teamWeekSchedule[awayTeam.id];
    if ((homeWeeks?.has(week) === true) || (awayWeeks?.has(week) === true)) return false;

    matchups.add(matchupKey);
    teamGamesCount[homeTeam.id] = homeCount + 1;
    teamGamesCount[awayTeam.id] = awayCount + 1;
    teamHomeGames[homeTeam.id] = (teamHomeGames[homeTeam.id] ?? 0) + 1;
    if (homeWeeks) homeWeeks.add(week);
    if (awayWeeks) awayWeeks.add(week);

    const baseDate = startDate ? new Date(startDate) : new Date();
    const gameDate = new Date(baseDate);
    gameDate.setDate(gameDate.getDate() + (week - 1) * 7);

    const now = new Date().toISOString();

    generatedGames.push({
      id: uuidv4(),
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
      stadiumId: homeTeam.stadiumId,
      seasonId,
      scheduledDate: gameDate.toISOString(),
      week,
      status: 'scheduled',
      homeScore: 0,
      awayScore: 0,
      quarter: 0,
      timeRemaining: '15:00',
      possession: null,
      createdAt: now,
      updatedAt: now,
    });

    return true;
  };

  // 1. Division games (6 games per team - play each division rival twice)
  for (const conference of ['AFC', 'NFC'] as const) {
    for (const division of ['North', 'South', 'East', 'West'] as const) {
      const divisionTeams = teamsByDivision[conference][division];
      // Each team plays every other team in division twice (home and away)
      for (let i = 0; i < divisionTeams.length; i++) {
        for (let j = i + 1; j < divisionTeams.length; j++) {
          const t1 = divisionTeams[i];
          const t2 = divisionTeams[j];
          // Find available weeks
          for (let week = 1; week <= 17; week++) {
            if (createGame(t1, t2, week)) break;
          }
          for (let week = 1; week <= 17; week++) {
            if (createGame(t2, t1, week)) break;
          }
        }
      }
    }
  }

  // 2. Conference games (4 games - play one other division in conference)
  const divisionPairings: Array<[('North' | 'South' | 'East' | 'West'), ('North' | 'South' | 'East' | 'West')]> = [
    ['North', 'South'],
    ['East', 'West'],
  ];

  for (const conference of ['AFC', 'NFC'] as const) {
    for (const [div1, div2] of divisionPairings) {
      const division1Teams = teamsByDivision[conference][div1];
      const division2Teams = teamsByDivision[conference][div2];

      for (let i = 0; i < 4; i++) {
        const team1 = division1Teams[i];
        const team2 = division2Teams[i];
        for (let week = 1; week <= 17; week++) {
          if (createGame(team1, team2, week)) break;
        }
      }
    }
  }

  // 3. Inter-conference games (4 games - play one NFC division)
  const interConferencePairings: Array<{ afc: ('North' | 'South' | 'East' | 'West'); nfc: ('North' | 'South' | 'East' | 'West') }> = [
    { afc: 'North', nfc: 'North' },
    { afc: 'South', nfc: 'South' },
    { afc: 'East', nfc: 'East' },
    { afc: 'West', nfc: 'West' },
  ];

  for (const { afc, nfc } of interConferencePairings) {
    const afcTeams = teamsByDivision['AFC'][afc];
    const nfcTeams = teamsByDivision['NFC'][nfc];

    for (let i = 0; i < 4; i++) {
      const t1 = afcTeams[i];
      const t2 = nfcTeams[i];
      for (let week = 1; week <= 17; week++) {
        if (createGame(t1, t2, week)) break;
      }
    }
  }

  // 4. Fill remaining games with intra-conference matchups
  for (const conference of ['AFC', 'NFC'] as const) {
    const conferenceTeams = [
      ...teamsByDivision[conference]['North'],
      ...teamsByDivision[conference]['South'],
      ...teamsByDivision[conference]['East'],
      ...teamsByDivision[conference]['West'],
    ];

    for (let i = 0; i < conferenceTeams.length; i++) {
      for (let j = i + 1; j < conferenceTeams.length; j++) {
        const team1 = conferenceTeams[i];
        const team2 = conferenceTeams[j];

        // Skip if already played
        const matchupKey = [team1.id, team2.id].sort().join('-');
        if (matchups.has(matchupKey) === true) continue;

        // Balance home games
        const homeCount1 = teamHomeGames[team1.id] ?? 0;
        const homeCount2 = teamHomeGames[team2.id] ?? 0;
        const homeTeam = homeCount1 <= homeCount2 ? team1 : team2;
        const awayTeam = homeTeam === team1 ? team2 : team1;

        for (let week = 1; week <= 17; week++) {
          if (createGame(homeTeam, awayTeam, week)) break;
        }
      }
    }
  }

  return generatedGames;
}
