import { Suspense } from 'react';

import { RosterScreen } from '@game/screens/rosterScreen/rosterScreen';

export default function RosterPage() {
  return (
    <Suspense>
      <RosterScreen />
    </Suspense>
  );
}
