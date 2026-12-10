import type { ReactNode } from 'react';

import { GameShell } from '@game/components/gameShell/gameShell';
import { MvdConversion } from '@game/components/mvdConversion/mvdConversion';
import { getMyTeam } from '@game/server/data/me/getMyTeam';
import { isMvdConversionDue } from '@game/server/mvd/isMvdConversionDue';
import { verifyPlayer } from '@game/server/session/verifyPlayer';

import { AccountOriginCapture } from '@/components/accountOriginCapture/accountOriginCapture';

export async function PlayerGameShell({ children }: { children: ReactNode }) {
  const player = await verifyPlayer();
  const team = player === null ? null : await getMyTeam(player);
  const conversionDue = player !== null && (await isMvdConversionDue(player));
  return (
    <>
      <AccountOriginCapture forget={player !== null} />
      <GameShell team={team} isAdmin={player?.admin === true} username={player?.username ?? null}>
        {children}
      </GameShell>
      {conversionDue && <MvdConversion />}
    </>
  );
}
