import type { SimulationPlayer, SimulationTeamRoster } from '@endzone/shared/types/simulation';

import { sketchTestRoster } from './sketchTestRoster';

function extra(id: string, position: string, number: number, overallRating: number) {
  return {
    id,
    firstName: 'Test',
    lastName: id.toUpperCase(),
    position,
    overallRating,
    number,
    attributes: {} as SimulationPlayer['attributes'],
    fatigue: 0,
  } satisfies SimulationPlayer;
}

export function kickTestRoster(prefix: string): SimulationTeamRoster {
  const roster = sketchTestRoster(prefix);
  const id = (role: string) => `${prefix}-${role}`;
  const bodies = [
    extra(id('p'), 'P', 5, 74),
    extra(id('ls'), 'LS', 55, 70),
    extra(id('kr'), 'WR', 82, 78),
    extra(id('pr'), 'CB', 83, 77),
    ...['TE', 'TE', 'RB', 'OG', 'OT', 'DT', 'DE', 'LB', 'LB', 'S', 'S', 'CB', 'WR', 'WR'].map(
      (position, i) => extra(id(`x${i}`), position, 60 + i, 60 + i)
    ),
  ];
  return {
    ...roster,
    players: [...roster.players, ...bodies],
    starters: {
      ...roster.starters,
      specialTeams: { k: id('k'), p: id('p'), ls: id('ls'), kr: id('kr'), pr: id('pr') },
    },
  };
}
