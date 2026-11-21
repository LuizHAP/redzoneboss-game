import type {
  HubGame,
  HubSnapshot,
  HubStandingRow,
  HubTeamSummary,
} from '@endzone/shared/types/hub';

import { makeJobStanding } from './jobStanding';

const TEAM_ROWS: Array<[string, string, string, string, string]> = [
  ['GB', 'Green Bay', 'Packers', '#203731', '#FFB612'],
  ['NO', 'New Orleans', 'Saints', '#D3BC8D', '#101820'],
  ['CHI', 'Chicago', 'Bears', '#0B162A', '#C83803'],
  ['DET', 'Detroit', 'Lions', '#0076B6', '#B0B7BC'],
  ['MIN', 'Minnesota', 'Vikings', '#4F2683', '#FFC62F'],
  ['ATL', 'Atlanta', 'Falcons', '#A71930', '#000000'],
  ['CAR', 'Carolina', 'Panthers', '#0085CA', '#101820'],
  ['TB', 'Tampa Bay', 'Buccaneers', '#D50A0A', '#34302B'],
  ['DAL', 'Dallas', 'Cowboys', '#003594', '#869397'],
  ['NYG', 'New York', 'Giants', '#0B2265', '#A71930'],
  ['PHI', 'Philadelphia', 'Eagles', '#004C54', '#A5ACAF'],
  ['WAS', 'Washington', 'Commanders', '#5A1414', '#FFB612'],
  ['ARI', 'Arizona', 'Cardinals', '#97233F', '#000000'],
  ['LAR', 'Los Angeles', 'Rams', '#003594', '#FFA300'],
  ['SF', 'San Francisco', '49ers', '#AA0000', '#B3995D'],
  ['SEA', 'Seattle', 'Seahawks', '#002244', '#69BE28'],
  ['BUF', 'Buffalo', 'Bills', '#00338D', '#C60C30'],
  ['MIA', 'Miami', 'Dolphins', '#008E97', '#FC4C02'],
  ['NE', 'New England', 'Patriots', '#002244', '#C60C30'],
  ['NYJ', 'New York', 'Jets', '#125740', '#FFFFFF'],
  ['BAL', 'Baltimore', 'Ravens', '#241773', '#9E7C0C'],
  ['CIN', 'Cincinnati', 'Bengals', '#FB4F14', '#000000'],
  ['CLE', 'Cleveland', 'Browns', '#311D00', '#FF3C00'],
  ['PIT', 'Pittsburgh', 'Steelers', '#FFB612', '#101820'],
  ['HOU', 'Houston', 'Texans', '#03202F', '#A71930'],
  ['IND', 'Indianapolis', 'Colts', '#002C5F', '#A2AAAD'],
  ['JAX', 'Jacksonville', 'Jaguars', '#006778', '#D7A22A'],
  ['TEN', 'Tennessee', 'Titans', '#0C2340', '#4B92DB'],
  ['DEN', 'Denver', 'Broncos', '#FB4F14', '#002244'],
  ['KC', 'Kansas City', 'Chiefs', '#E31837', '#FFB81C'],
  ['LV', 'Las Vegas', 'Raiders', '#000000', '#A5ACAF'],
  ['LAC', 'Los Angeles', 'Chargers', '#0080C6', '#FFC20E'],
];

export const hubTeams: Record<string, HubTeamSummary> = Object.fromEntries(
  TEAM_ROWS.map(([abbreviation, city, name, primaryColor, secondaryColor]) => [
    abbreviation,
    {
      id: `team-${abbreviation.toLowerCase()}`,
      city,
      name,
      abbreviation,
      primaryColor,
      secondaryColor,
      logoUrl: null,
    },
  ])
);

const RECORDS: Record<string, { wins: number; losses: number; ties: number }> = {
  GB: { wins: 3, losses: 3, ties: 0 },
  NO: { wins: 2, losses: 4, ties: 0 },
  CHI: { wins: 1, losses: 5, ties: 0 },
  DET: { wins: 4, losses: 2, ties: 0 },
  MIN: { wins: 3, losses: 3, ties: 0 },
};

export function makeHubGame(
  week: number,
  home: string,
  away: string,
  status: HubGame['status'] = 'scheduled',
  score: [number, number] = [0, 0]
): HubGame {
  const side = (abbreviation: string, points: number) => ({
    team: hubTeams[abbreviation]!,
    record: RECORDS[abbreviation] ?? { wins: 3, losses: 3, ties: 0 },
    score: points,
    seed: null,
  });
  return {
    id: `game-w${week}-${home.toLowerCase()}-${away.toLowerCase()}`,
    week,
    status,
    scheduledDate: `2026-10-${String(week + 11).padStart(2, '0')}`,
    kickoff: { date: `2026-10-${String(week + 11).padStart(2, '0')}`, time: '1:00 PM' },
    live: null,
    matchup: { division: null, stadium: null },
    home: side(home, score[0]),
    away: side(away, score[1]),
    playoffRound: null,
  };
}

function standingRow(
  abbreviation: string,
  position: number,
  pointsFor: number,
  pointsAgainst: number
): HubStandingRow {
  const { wins, losses, ties } = RECORDS[abbreviation]!;
  return {
    team: hubTeams[abbreviation]!,
    wins,
    losses,
    ties,
    pointsFor,
    pointsAgainst,
    winPercentage: (wins + ties / 2) / (wins + losses + ties),
    pointDifferential: pointsFor - pointsAgainst,
    position,
  };
}

const OTHER_WEEK_7_TEAMS = TEAM_ROWS.map(([abbreviation]) => abbreviation).filter(
  (abbreviation) => abbreviation !== 'GB' && abbreviation !== 'NO'
);

export const weekSevenGame = makeHubGame(7, 'GB', 'NO');
export const weekEightGame = makeHubGame(8, 'CHI', 'GB');

/** A complete game-day snapshot: Green Bay in week 7 of 2026. */
export function makeHubSnapshot(overrides: Partial<HubSnapshot> = {}): HubSnapshot {
  const otherGames = Array.from({ length: 15 }, (_, i) =>
    makeHubGame(7, OTHER_WEEK_7_TEAMS[i * 2]!, OTHER_WEEK_7_TEAMS[i * 2 + 1]!)
  );
  return {
    team: {
      ...hubTeams.GB!,
      conference: 'NFC',
      division: 'North',
      stadium: { name: 'Lambeau Field', capacity: 81441 },
    },
    season: { id: 'season-2026', year: 2026, status: 'regular', currentWeek: 7, totalWeeks: 18 },
    record: {
      wins: 3,
      losses: 3,
      ties: 0,
      pointsFor: 131,
      pointsAgainst: 127,
      divisionPosition: 2,
    },
    weekCard: {
      state: 'gameDay',
      game: weekSevenGame,
      nextGame: weekEightGame,
      strength: { home: 74, away: 71 },
      offWeek: null,
      advance: null,
    },
    weekGames: [weekSevenGame, ...otherGames],
    results: [
      makeHubGame(6, 'GB', 'MIN', 'completed', [24, 17]),
      makeHubGame(5, 'DET', 'GB', 'completed', [31, 20]),
      makeHubGame(4, 'GB', 'CHI', 'completed', [27, 13]),
      makeHubGame(3, 'ATL', 'GB', 'completed', [24, 21]),
      makeHubGame(2, 'GB', 'DAL', 'completed', [14, 28]),
    ],
    upcoming: [
      weekSevenGame,
      weekEightGame,
      makeHubGame(9, 'GB', 'DET'),
      makeHubGame(10, 'MIN', 'GB'),
      makeHubGame(11, 'GB', 'SEA'),
    ],
    division: [
      standingRow('DET', 1, 150, 120),
      standingRow('GB', 2, 131, 127),
      standingRow('MIN', 3, 120, 132),
      standingRow('CHI', 4, 90, 160),
    ],
    roster: {
      count: 56,
      averageOverall: 68,
      topPlayers: [
        {
          id: 'p-1',
          firstName: 'Marcus',
          lastName: 'Hill',
          position: 'QB',
          number: 10,
          overall: 88,
        },
        {
          id: 'p-2',
          firstName: 'Dante',
          lastName: 'Brooks',
          position: 'WR',
          number: 18,
          overall: 85,
        },
        {
          id: 'p-3',
          firstName: 'Kofi',
          lastName: 'Mensah',
          position: 'DE',
          number: 91,
          overall: 84,
        },
      ],
      payroll: 646_600_000,
      salaryCap: 255_400_000,
      salaryFloor: 229_900_000,
    },
    playoffs: null,
    seasonResult: null,
    offseason: null,
    recap: null,
    news: [],
    job: makeJobStanding(),
    press: null,
    market: { window: 'open', space: 24_300_000, freeAgentCount: 214 },
    draft: null,
    renewals: null,
    tradeProposals: null,
    ...overrides,
  };
}
