import type { ReactNode } from 'react';

import { GameShell } from '@game/components/gameShell/gameShell';
import { getMyTeam } from '@game/server/data/me/getMyTeam';
import { verifyPlayer } from '@game/server/session/verifyPlayer';

export async function PlayerGameShell({ children }: { children: ReactNode }) {
  const player = await verifyPlayer();
  const team = player === null ? null : await getMyTeam(player);
  return (
    <GameShell team={team} isAdmin={player?.admin === true} username={player?.username ?? null}>
      {children}
    </GameShell>
  );
}
