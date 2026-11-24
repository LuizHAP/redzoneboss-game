import type { PlayerStatLine } from '@endzone/shared/types/playerPage';

export interface StatRow {
  label: string;
  value: string;
}

export interface StatBlock {
  title: string;
  rows: StatRow[];
}

type Group = 'passing' | 'rushing' | 'receiving' | 'defense' | 'kicking' | 'punting';

const GROUPS: [readonly string[], Group[]][] = [
  [['QB'], ['passing', 'rushing']],
  [
    ['RB', 'FB'],
    ['rushing', 'receiving'],
  ],
  [['WR', 'TE'], ['receiving']],
  [['DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB', 'CB', 'FS', 'SS'], ['defense']],
  [['K'], ['kicking']],
  [['P'], ['punting']],
];

const count = (n: number) => n.toLocaleString('en-US');
const ratio = (part: number, whole: number) => (whole === 0 ? '—' : (part / whole).toFixed(1));
const percent = (part: number, whole: number) =>
  whole === 0 ? '—' : `${((part / whole) * 100).toFixed(1)}%`;
const row = (label: string, value: string): StatRow => ({ label, value });

const BLOCKS: Record<Group, (s: PlayerStatLine) => StatBlock> = {
  passing: (s) => ({
    title: 'Passing',
    rows: [
      row('Completions', `${count(s.completions)} of ${count(s.attempts)}`),
      row('Completion %', percent(s.completions, s.attempts)),
      row('Yards', count(s.passingYards)),
      row('Touchdowns', count(s.passingTouchdowns)),
      row('Interceptions', count(s.interceptions)),
    ],
  }),
  rushing: (s) => ({
    title: 'Rushing',
    rows: [
      row('Carries', count(s.carries)),
      row('Yards', count(s.rushingYards)),
      row('Yards per carry', ratio(s.rushingYards, s.carries)),
      row('Touchdowns', count(s.rushingTouchdowns)),
    ],
  }),
  receiving: (s) => ({
    title: 'Receiving',
    rows: [
      row('Targets', count(s.targets)),
      row('Receptions', count(s.receptions)),
      row('Yards', count(s.receivingYards)),
      row('Yards per catch', ratio(s.receivingYards, s.receptions)),
      row('Touchdowns', count(s.receivingTouchdowns)),
    ],
  }),
  defense: (s) => ({
    title: 'Defense',
    rows: [
      row('Tackles', count(s.tackles)),
      row('Sacks', count(s.sacks)),
      row('Forced fumbles', count(s.forcedFumbles)),
      row('Interceptions', count(s.defensiveInterceptions)),
    ],
  }),
  kicking: (s) => ({
    title: 'Kicking',
    rows: [
      row('Field goals', `${count(s.fieldGoalsMade)} of ${count(s.fieldGoalsAttempted)}`),
      row('Field goal %', percent(s.fieldGoalsMade, s.fieldGoalsAttempted)),
      row('Extra points', `${count(s.extraPointsMade)} of ${count(s.extraPointsAttempted)}`),
    ],
  }),
  punting: (s) => ({
    title: 'Punting',
    rows: [
      row('Punts', count(s.punts)),
      row('Yards', count(s.puntYards)),
      row('Average', ratio(s.puntYards, s.punts)),
    ],
  }),
};

const HEADLINES: Record<Group, (s: PlayerStatLine) => StatRow[]> = {
  passing: (s) => [
    row('Pass yds', count(s.passingYards)),
    row('Pass TD', count(s.passingTouchdowns)),
  ],
  rushing: (s) => [
    row('Scrimmage yds', count(s.rushingYards + s.receivingYards)),
    row('Touchdowns', count(s.rushingTouchdowns + s.receivingTouchdowns)),
  ],
  receiving: (s) => [
    row('Rec yds', count(s.receivingYards)),
    row('Rec TD', count(s.receivingTouchdowns)),
  ],
  defense: (s) => [row('Tackles', count(s.tackles)), row('Sacks', count(s.sacks))],
  kicking: (s) => [
    row('FG made', count(s.fieldGoalsMade)),
    row('XP made', count(s.extraPointsMade)),
  ],
  punting: (s) => [row('Punts', count(s.punts)), row('Average', ratio(s.puntYards, s.punts))],
};

const groupsOf = (position: string) =>
  GROUPS.find(([positions]) => positions.includes(position))?.[1] ?? [];

/** The season's blocks of a position group: passing and rushing for a quarterback, and so on */
export function statBlocksOf(position: string, stats: PlayerStatLine): StatBlock[] {
  return groupsOf(position).map((group) => BLOCKS[group](stats));
}

/** Games, then the two numbers that tell a player of this position's season */
export function statHeadlineOf(position: string, stats: PlayerStatLine): StatRow[] {
  const [first] = groupsOf(position);
  return [row('Games', count(stats.gamesPlayed)), ...(first ? HEADLINES[first](stats) : [])];
}
