import { redirect } from 'next/navigation';

import { gamePaths, isGameReturnUrl } from '@game/navigation/gamePaths';
import { mvdCidToCarry } from '@game/server/mvd/mvdCidToCarry';
import { mayPlay } from '@game/server/session/mayPlay';
import { verifyPlayer } from '@game/server/session/verifyPlayer';

import { appendMvdCid } from '@/lib/mvd/appendMvdCid';

interface GameEntryPageProps {
  searchParams?: Promise<{ returnUrl?: string | string[]; mvd_cid?: string | string[] }>;
}

export default async function GameEntryPage({
  searchParams,
}: GameEntryPageProps = {}): Promise<never> {
  const params = await searchParams;
  const cid = await mvdCidToCarry(params?.mvd_cid);
  const go = (path: string): never => redirect(cid === null ? path : appendMvdCid(path, cid));
  const player = await verifyPlayer();
  if (player === null) {
    return go(gamePaths.login);
  }
  if (!(await mayPlay(player))) {
    return go(gamePaths.maintenance);
  }
  const asked = params?.returnUrl;
  const returnUrl = isGameReturnUrl(asked) && asked !== gamePaths.entry ? asked : null;
  if (!player.usernameChosen) {
    return go(
      returnUrl === null
        ? gamePaths.username
        : `${gamePaths.username}?${new URLSearchParams({ returnUrl }).toString()}`
    );
  }
  if (returnUrl !== null) {
    return go(returnUrl);
  }
  return go(player.career === null ? gamePaths.franchise : gamePaths.dashboard);
}
