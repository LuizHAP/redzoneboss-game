import { Suspense } from 'react';

import { StandingsScreen } from '@game/screens/standingsScreen/standingsScreen';

export default function StandingsPage() {
  return (
    <Suspense>
      <StandingsScreen />
    </Suspense>
  );
}
