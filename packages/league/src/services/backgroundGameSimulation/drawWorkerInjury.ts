import { applyInjury } from '@endzone/engine/injuries/applyInjury/applyInjury';
import {
  drawPlayInjury,
  isCollisionPlay,
} from '@endzone/engine/injuries/drawPlayInjury/drawPlayInjury';
import { exposedPlayers } from '@endzone/engine/injuries/exposedPlayers/exposedPlayers';
import { INJURY_KICKOFF_SALT, INJURY_SALT } from '@endzone/engine/injuries/injurySalts';
import { createRandomGenerator } from '@endzone/engine/randomGenerator';
import type { GameInjury } from '@endzone/shared/types/injury';
import type { SimulationTeamRoster } from '@endzone/shared/types/simulation';

import { skillGroupsOf } from './skillGroupsOf';
import { seedOf } from './snapSeed/snapSeed';
import type { BackgroundGameWorker } from './types';

function startingIdsOf(roster: SimulationTeamRoster): string[] {
  const { offense, defense, specialTeams } = roster.starters;
  return [...Object.values(offense), ...Object.values(defense), ...Object.values(specialTeams)];
}

// The lists the live plays choose among, without the hurt. A position with nobody left, the only
// quarterback hurt, takes the player the starters were chosen again with.
export function refreshSkillGroups(worker: BackgroundGameWorker, side: 'home' | 'away'): void {
  const roster = side === 'home' ? worker.sharedHomeRoster : worker.sharedAwayRoster;
  if (roster === undefined) return;
  const groups = skillGroupsOf(roster.players.filter((player) => player.injury === undefined));
  const { offense } = roster.starters;
  const qb = groups.qb ?? (offense.qb === '' ? undefined : offense.qb);
  const rbs = groups.rbs.length > 0 ? groups.rbs : [offense.rb1, offense.rb2 ?? ''].filter(Boolean);
  const wrs =
    groups.wrs.length > 0
      ? groups.wrs
      : [offense.wr1, offense.wr2, offense.wr3 ?? '', offense.te].filter(Boolean);
  if (side === 'home') {
    if (qb !== undefined) worker.homeQB = qb;
    worker.homeRBs = rbs;
    worker.homeWRs = wrs;
  } else {
    if (qb !== undefined) worker.awayQB = qb;
    worker.awayRBs = rbs;
    worker.awayWRs = wrs;
  }
}

function drawFor(
  worker: BackgroundGameWorker,
  salt: number,
  kind: 'scrimmage' | 'kickoff',
  offense: 'home' | 'away',
  afterKickoff: boolean
): GameInjury[] {
  const home = worker.sharedHomeRoster;
  const away = worker.sharedAwayRoster;
  if (worker.drawInjuries !== true || home === undefined || away === undefined) return [];

  const seed = (seedOf(worker.gameId, worker.playCount, worker.seedVariation ?? 0) ^ salt) >>> 0;
  const followUps = Math.imul(worker.followUps?.length ?? 0, 0x9e3779b1);
  const rng = createRandomGenerator((seed ^ followUps) >>> 0);
  const [attack, defend] = offense === 'home' ? [home, away] : [away, home];
  const draw = drawPlayInjury(rng, exposedPlayers(attack, defend, kind));
  if (!draw) return [];

  worker.startingIds ??= [...startingIdsOf(home), ...startingIdsOf(away)];
  const side = draw.teamId === home.teamId ? 'home' : 'away';
  const roster = side === 'home' ? home : away;
  applyInjury(roster, draw);
  refreshSkillGroups(worker, side);

  const player = roster.players.find((candidate) => candidate.id === draw.playerId);
  const injury: GameInjury = {
    playerId: draw.playerId,
    playerName: player ? `${player.firstName} ${player.lastName}` : draw.playerId,
    teamId: draw.teamId,
    position: draw.position,
    name: draw.name,
    weeks: draw.weeks,
    starter: worker.startingIds.includes(draw.playerId),
    playCount: worker.playCount,
    ...(afterKickoff ? { afterKickoff } : {}),
  };
  worker.injuries = [...(worker.injuries ?? []), injury];
  worker.rostersChanged = true;
  return [injury];
}

export function drawWorkerInjury(worker: BackgroundGameWorker, playType: string): GameInjury[] {
  if (!isCollisionPlay(playType)) return [];
  return drawFor(worker, INJURY_SALT, 'scrimmage', worker.possession, false);
}

// The ball is already with the receiving team when this runs.
export function drawKickoffInjury(
  worker: BackgroundGameWorker,
  kickoff: { isTouchback: boolean; returnYards: number }
): GameInjury[] {
  if (!isCollisionPlay('kickoff', !kickoff.isTouchback)) return [];
  return drawFor(worker, INJURY_KICKOFF_SALT, 'kickoff', worker.possession, true);
}
