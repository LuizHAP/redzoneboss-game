import { noBests } from './seasonBests/seasonBests';
import type { NewsGame, NewsTeam, PlayerGameLine, TeamRecord, WeekNewsInput } from './types';

export function teamsForTest(ids: string[]): Map<string, NewsTeam> {
  return new Map(
    ids.map((id) => [
      id,
      {
        id,
        city: `${id.toUpperCase()} City`,
        name: `T${id.toUpperCase()}`,
        abbreviation: id.toUpperCase(),
      },
    ])
  );
}

export function gameForTest(game: Partial<NewsGame> & Pick<NewsGame, 'id'>): NewsGame {
  return {
    homeTeamId: 'a',
    awayTeamId: 'b',
    homeScore: 24,
    awayScore: 20,
    overtime: false,
    ...game,
  };
}

export function lineForTest(line: Partial<PlayerGameLine>): PlayerGameLine {
  return {
    gameId: 'g1',
    playerId: 'p1',
    teamId: 'a',
    passingYards: 0,
    rushingYards: 0,
    receivingYards: 0,
    touchdowns: 0,
    ...line,
  };
}

export function recordsForTest(entries: Record<string, [number, number, number?]>) {
  return new Map<string, TeamRecord>(
    Object.entries(entries).map(([id, [wins, losses, ties = 0]]) => [id, { wins, losses, ties }])
  );
}

export function weekInputForTest(input: Partial<WeekNewsInput> = {}): WeekNewsInput {
  return {
    seasonId: 's1',
    week: 5,
    games: [],
    records: recordsForTest({ a: [2, 2], b: [2, 2], c: [2, 2], d: [2, 2] }),
    lines: [],
    bests: noBests(),
    teams: teamsForTest(['a', 'b', 'c', 'd']),
    players: new Map([
      ['p1', 'Pat Passer'],
      ['p2', 'Rex Runner'],
    ]),
    playoffFacts: null,
    injuries: [],
    yourTeamId: null,
    ...input,
  };
}
