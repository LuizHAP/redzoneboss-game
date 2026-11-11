import type { Database } from '@endzone/database/types';
import type { ReleaseReason } from '@endzone/shared/types/market';

import { readTeamCap, type MarketScope } from './marketContext';
import { releaseRule } from '../../domains/market/releaseRule/releaseRule';
import { freePlayers, lockCareer } from '../../repositories/market/marketRows';

export type ReleaseResult =
  | { released: true; spaceGained: number; position: string }
  | { released: false; reason: ReleaseReason };

export async function releasePlayer(
  db: Database,
  scope: MarketScope,
  playerId: string
): Promise<ReleaseResult> {
  return db.transaction(async (tx) => {
    await lockCareer(tx, scope.careerId);
    const { players } = await readTeamCap(tx, scope);
    const target = players.find((player) => player.playerId === playerId);
    if (target === undefined) return { released: false, reason: 'not_on_team' };
    const active = players.filter((player) => player.status === 'active');
    const reason = releaseRule({
      activeCount: active.length,
      releasing: { position: target.position, active: target.status === 'active' },
      sameActivePositionCount: active.filter((player) => player.position === target.position)
        .length,
    });
    if (reason !== null) return { released: false, reason };
    await freePlayers(tx, scope.careerId, [playerId]);
    return { released: true, spaceGained: target.salary, position: target.position };
  });
}
