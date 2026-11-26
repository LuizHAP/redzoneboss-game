import { useRouter } from 'next/navigation';

import type { AdminToolId } from '../types';

import { gamePaths } from '@game/navigation/gamePaths';
import { leaveTeam } from '@game/server/actions/me/leaveTeam';
import { restartCareer } from '@game/server/actions/me/restartCareer';
import { resetSeason } from '@game/server/actions/season/resetSeason';
import type { ActionResult } from '@game/server/actions/types';

export function useAdminTool(
  id: AdminToolId,
  close: () => void
): { run: () => Promise<ActionResult<unknown>>; onDone: () => void } {
  const router = useRouter();
  switch (id) {
    case 'restart':
      return { run: restartCareer, onDone: () => router.push(gamePaths.franchiseRestarted) };
    case 'changeTeam':
      return { run: leaveTeam, onDone: () => router.push(gamePaths.franchiseRestarted) };
    case 'resetSeason':
      return {
        run: resetSeason,
        onDone: () => {
          close();
          router.refresh();
        },
      };
  }
}
