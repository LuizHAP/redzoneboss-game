import 'server-only';

import type { LiveInjuryView } from '@endzone/league/services/backgroundGameSimulation/types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import type { VerifiedPlayer } from '@game/server/session/types';

export function sendPlayerInjuries(player: VerifiedPlayer, injuries: LiveInjuryView[]): void {
  for (const injury of injuries) {
    if (injury.teamId !== player.teamId) continue;
    captureServerEvent(player, 'player_injured', {
      position: injury.position,
      weeks: injury.weeks ?? 'season',
      starter: injury.starter,
    });
  }
}
