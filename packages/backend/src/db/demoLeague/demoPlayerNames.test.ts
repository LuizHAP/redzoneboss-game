import { ROOKIE_NAMES } from '@endzone/league/domains/offseason/rookieNames/rookieFullNames';
import { describe, expect, it } from 'vitest';

import { demoFirstNames, demoLastNames } from './demoNamePools';
import { generateDemoPlayerNames } from './demoPlayerNames';
import { findRealMarks } from './findRealMarks';
import { readRealMarks } from './readRealMarks';

import { firstNames, generateAllPlayers, lastNames } from '@/db/seeds/data/players';

const referencePlayerIds = generateAllPlayers().map((player) => player.id);
const athleteNames = readRealMarks().athleteNames;

describe('generateDemoPlayerNames', () => {
  it('gives the same players the same names on every run, whatever their order', () => {
    const ids = referencePlayerIds.slice(0, 50);

    expect(generateDemoPlayerNames([...ids].reverse(), athleteNames)).toEqual(
      generateDemoPlayerNames(ids, athleteNames)
    );
  });

  it('names every reference player, with no name twice and no real athlete', () => {
    const names = generateDemoPlayerNames(referencePlayerIds, athleteNames);
    const fullNames = names.map((name) => `${name.firstName} ${name.lastName}`);

    expect(referencePlayerIds).toHaveLength(1792);
    expect(new Set(names.map((name) => name.playerId))).toEqual(new Set(referencePlayerIds));
    expect(findRealMarks({ teams: [], playerNames: fullNames }, readRealMarks())).toEqual([]);
  });

  it('draws from pools that share no name with the real generator', () => {
    const real = new Set([...firstNames, ...lastNames].map((name) => name.toLowerCase()));

    expect(demoFirstNames.length).toBeGreaterThanOrEqual(250);
    expect(demoLastNames.length).toBeGreaterThanOrEqual(450);
    expect(
      [...demoFirstNames, ...demoLastNames].filter((name) => real.has(name.toLowerCase()))
    ).toEqual([]);
  });
});

describe('the names generated rookies take', () => {
  it('are distinct pairs of the demo pools and none sounds like a real athlete', () => {
    const firsts = new Set(demoFirstNames);
    const lasts = new Set(demoLastNames);

    expect(new Set(ROOKIE_NAMES).size).toBe(ROOKIE_NAMES.length);
    expect(
      ROOKIE_NAMES.filter((name) => {
        const [first, ...last] = name.split(' ');
        return !firsts.has(first!) || !lasts.has(last.join(' '));
      })
    ).toEqual([]);
    expect(findRealMarks({ teams: [], playerNames: [...ROOKIE_NAMES] }, readRealMarks())).toEqual(
      []
    );
  });
});
