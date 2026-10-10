import { Suspense } from 'react';

import { ProfileScreen } from '@game/screens/profileScreen/profileScreen';

export default function ProfilePage() {
  return (
    <Suspense>
      <ProfileScreen />
    </Suspense>
  );
}
