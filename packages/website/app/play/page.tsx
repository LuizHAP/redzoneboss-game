import { redirect } from 'next/navigation';

import { gamePaths, isGameReturnUrl } from '@game/navigation/gamePaths';
import { mayPlay } from '@game/server/session/mayPlay';
import { verifyPlayer } from '@game/server/session/verifyPlayer';

interface GameEntryPageProps {
  searchParams?: Promise<{ returnUrl?: string | string[] }>;
}

export default async function GameEntryPage({
  searchParams,
}: GameEntryPageProps = {}): Promise<never> {
  const player = await verifyPlayer();
  if (player === null) {
    redirect(gamePaths.login);
  }
  if (!(await mayPlay(player))) {
    redirect(gamePaths.maintenance);
  }
  const asked = (await searchParams)?.returnUrl;
  const returnUrl = isGameReturnUrl(asked) && asked !== gamePaths.entry ? asked : null;
  if (!player.usernameChosen) {
    redirect(
      returnUrl === null
        ? gamePaths.username
        : `${gamePaths.username}?${new URLSearchParams({ returnUrl }).toString()}`
    );
  }
  if (returnUrl !== null) {
    redirect(returnUrl);
  }
  redirect(player.career === null ? gamePaths.franchise : gamePaths.dashboard);
}
