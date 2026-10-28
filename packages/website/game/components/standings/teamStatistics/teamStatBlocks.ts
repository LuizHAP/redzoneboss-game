import type { AggregateStats, SeasonStats } from './types';

export interface StatRow {
  label: string;
  value: string;
}

export interface StatBlockData {
  title: string;
  rows: StatRow[];
}

const number = (value: number) => value.toLocaleString('en-US');
const percent = (part: number, whole: number) =>
  whole === 0 ? '0.0%' : `${((part / whole) * 100).toFixed(1)}%`;

export function teamStatBlocks(
  season: SeasonStats | null,
  totals: AggregateStats | null
): StatBlockData[] {
  const games = totals?.gamesPlayed ?? 0;
  const perGame = (total: number) => (games === 0 ? '0.0' : (total / games).toFixed(1));
  const pointsFor = season?.pointsFor ?? 0;
  const pointsAgainst = season?.pointsAgainst ?? 0;
  const t = {
    totalYards: totals?.totalYards ?? 0,
    passingYards: totals?.passingYards ?? 0,
    rushingYards: totals?.rushingYards ?? 0,
    fieldGoalsMade: totals?.fieldGoalsMade ?? 0,
    fieldGoalsAttempted: totals?.fieldGoalsAttempted ?? 0,
  };

  const blocks: StatBlockData[] = [
    {
      title: 'Scoring',
      rows: [
        { label: 'Points For', value: number(pointsFor) },
        { label: 'Points Against', value: number(pointsAgainst) },
      ],
    },
    {
      title: 'Offense',
      rows: [
        { label: 'Total Yards', value: number(t.totalYards) },
        { label: 'Pass Yards', value: number(t.passingYards) },
        { label: 'Rush Yards', value: number(t.rushingYards) },
        { label: 'First Downs', value: number(totals?.firstDowns ?? 0) },
        {
          label: '3rd Down %',
          value: percent(totals?.thirdDownConversions ?? 0, totals?.thirdDownAttempts ?? 0),
        },
      ],
    },
    {
      title: 'Turnovers & Penalties',
      rows: [
        { label: 'Turnovers', value: number(totals?.turnovers ?? 0) },
        { label: 'Penalties', value: number(totals?.penalties ?? 0) },
        { label: 'Penalty Yards', value: number(totals?.penaltyYards ?? 0) },
      ],
    },
    {
      title: 'Special Teams',
      rows: [
        { label: 'FG Made', value: `${t.fieldGoalsMade} of ${t.fieldGoalsAttempted}` },
        { label: 'FG Percentage', value: percent(t.fieldGoalsMade, t.fieldGoalsAttempted) },
      ],
    },
  ];
  if (games > 0) {
    blocks.push({
      title: 'Per Game Averages',
      rows: [
        { label: 'Points', value: perGame(pointsFor) },
        { label: 'Points Allowed', value: perGame(pointsAgainst) },
        { label: 'YPG', value: perGame(t.totalYards) },
        { label: 'Pass YPG', value: perGame(t.passingYards) },
        { label: 'Rush YPG', value: perGame(t.rushingYards) },
      ],
    });
  }
  return blocks;
}
