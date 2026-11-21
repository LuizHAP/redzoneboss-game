import type { SimulationPlayer, SimulationTeamRoster } from '@endzone/shared/types/simulation';

const OFFENSE: [string, string][] = [
  ['qb', 'QB'],
  ['rb1', 'RB'],
  ['rb2', 'FB'],
  ['wr1', 'WR'],
  ['wr2', 'WR'],
  ['wr3', 'WR'],
  ['te', 'TE'],
  ['lt', 'LT'],
  ['lg', 'LG'],
  ['c', 'C'],
  ['rg', 'RG'],
  ['rt', 'RT'],
];
const DEFENSE: [string, string][] = [
  ['de1', 'DE'],
  ['de2', 'DE'],
  ['dt1', 'DT'],
  ['dt2', 'DT'],
  ['olb1', 'OLB'],
  ['olb2', 'OLB'],
  ['mlb', 'MLB'],
  ['cb1', 'CB'],
  ['cb2', 'CB'],
  ['fs', 'FS'],
  ['ss', 'SS'],
];

function player(
  id: string,
  position: string,
  number: number,
  overallRating = 80
): SimulationPlayer {
  return {
    id,
    firstName: 'Test',
    lastName: id.toUpperCase(),
    position,
    overallRating,
    number,
    attributes: {} as SimulationPlayer['attributes'],
    fatigue: 0,
  };
}

/** A full team with starters at every slot, plus a backup WR, CB and LB named `<prefix>-wr4`, `-cb3`, `-lb4`. */
export function sketchTestRoster(prefix: string): SimulationTeamRoster {
  const offense = OFFENSE.map(([role, position], i) =>
    player(`${prefix}-${role}`, position, i + 1)
  );
  const defense = DEFENSE.map(([role, position], i) =>
    player(`${prefix}-${role}`, position, i + 50)
  );
  const backups = [
    player(`${prefix}-wr4`, 'WR', 19, 70),
    player(`${prefix}-cb3`, 'CB', 39, 72),
    player(`${prefix}-lb4`, 'OLB', 49, 68),
    player(`${prefix}-k`, 'K', 9, 75),
  ];
  const id = (role: string) => `${prefix}-${role}`;
  return {
    teamId: `team-${prefix}`,
    teamName: prefix,
    teamCity: prefix,
    teamAbbreviation: prefix.toUpperCase(),
    teamPrimaryColor: '#d50a0a',
    teamSecondaryColor: '#ff7900',
    players: [...offense, ...defense, ...backups],
    starters: {
      offense: {
        qb: id('qb'),
        rb1: id('rb1'),
        rb2: id('rb2'),
        wr1: id('wr1'),
        wr2: id('wr2'),
        wr3: id('wr3'),
        te: id('te'),
        lt: id('lt'),
        lg: id('lg'),
        c: id('c'),
        rg: id('rg'),
        rt: id('rt'),
      },
      defense: {
        de1: id('de1'),
        de2: id('de2'),
        dt1: id('dt1'),
        dt2: id('dt2'),
        olb1: id('olb1'),
        olb2: id('olb2'),
        mlb: id('mlb'),
        cb1: id('cb1'),
        cb2: id('cb2'),
        fs: id('fs'),
        ss: id('ss'),
      },
      specialTeams: { k: id('k'), p: id('k') },
    },
  };
}
