import { notFound } from 'next/navigation';

import { gamePaths } from '@game/navigation/gamePaths';
import { ProfileScreen } from '@game/screens/profileScreen/profileScreen';
import { getProfile } from '@game/server/data/me/getProfile';
import { requirePlayer } from '@game/server/session/requirePlayer';

export default async function ProfilePage() {
  const profile = await getProfile(await requirePlayer(gamePaths.profile));
  if (profile === null) {
    notFound();
  }
  return <ProfileScreen profile={profile} />;
}
