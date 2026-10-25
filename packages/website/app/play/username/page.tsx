import { notFound, redirect } from 'next/navigation';

import { gamePaths, isGameReturnUrl } from '@game/navigation/gamePaths';
import { UsernameScreen } from '@game/screens/usernameScreen/usernameScreen';
import { getProfile } from '@game/server/data/me/getProfile';
import { requirePlayer } from '@game/server/session/requirePlayer';

interface UsernamePageProps {
  searchParams: Promise<{ returnUrl?: string | string[] }>;
}

export default async function UsernamePage({ searchParams }: UsernamePageProps) {
  const asked = (await searchParams).returnUrl;
  const returnUrl = isGameReturnUrl(asked) && asked !== gamePaths.entry ? asked : null;
  const player = await requirePlayer(gamePaths.username);
  if (player.usernameChosen) {
    redirect(returnUrl ?? gamePaths.entry);
  }
  const profile = await getProfile(player);
  if (profile === null) {
    notFound();
  }
  return <UsernameScreen username={profile.user.username} returnUrl={returnUrl} />;
}
