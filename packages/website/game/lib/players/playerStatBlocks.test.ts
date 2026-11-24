import type { PlayerStatLine } from '@endzone/shared/types/playerPage';
import { describe, expect, it } from 'vitest';

import { ordinal } from './ordinal';
import { statBlocksOf, statHeadlineOf } from './playerStatBlocks';

const NONE: PlayerStatLine = {
  gamesPlayed: 0,
  attempts: 0,
  completions: 0,
  passingYards: 0,
  passingTouchdowns: 0,
  interceptions: 0,
  carries: 0,
  rushingYards: 0,
  rushingTouchdowns: 0,
  targets: 0,
  receptions: 0,
  receivingYards: 0,
  receivingTouchdowns: 0,
  tackles: 0,
  sacks: 0,
  forcedFumbles: 0,
  defensiveInterceptions: 0,
  fieldGoalsMade: 0,
  fieldGoalsAttempted: 0,
  extraPointsMade: 0,
  extraPointsAttempted: 0,
  punts: 0,
  puntYards: 0,
};

const GIBBS: PlayerStatLine = {
  ...NONE,
  gamesPlayed: 8,
  carries: 177,
  rushingYards: 898,
  rushingTouchdowns: 8,
  targets: 71,
  receptions: 59,
  receivingYards: 515,
  receivingTouchdowns: 2,
};

const values = (rows: { label: string; value: string }[]) =>
  rows.map((row) => [row.label, row.value]);

describe('statHeadlineOf', () => {
  it("tells a running back's season by games, scrimmage yards and touchdowns", () => {
    expect(values(statHeadlineOf('RB', GIBBS))).toEqual([
      ['Games', '8'],
      ['Scrimmage yds', '1,413'],
      ['Touchdowns', '10'],
    ]);
  });

  it('has only the games for a lineman', () => {
    expect(values(statHeadlineOf('LT', { ...NONE, gamesPlayed: 3 }))).toEqual([['Games', '3']]);
  });
});

describe('statBlocksOf', () => {
  it('shows a running back his rushing and receiving, with the averages', () => {
    const blocks = statBlocksOf('RB', GIBBS);

    expect(blocks.map((block) => block.title)).toEqual(['Rushing', 'Receiving']);
    expect(values(blocks[0]!.rows)).toContainEqual(['Yards per carry', '5.1']);
    expect(values(blocks[1]!.rows)).toContainEqual(['Yards per catch', '8.7']);
  });

  it('shows a dash for an average of nothing', () => {
    const [kicking] = statBlocksOf('K', NONE);

    expect(values(kicking!.rows)).toContainEqual(['Field goal %', '—']);
  });

  it('shows a quarterback passing first, then rushing', () => {
    expect(statBlocksOf('QB', NONE).map((block) => block.title)).toEqual(['Passing', 'Rushing']);
  });
});

describe('ordinal', () => {
  it('reads ranks as English ordinals, the teens included', () => {
    expect([1, 2, 3, 4, 9, 11, 12, 13, 21, 22, 75, 112].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '9th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
      '75th',
      '112th',
    ]);
  });
});
