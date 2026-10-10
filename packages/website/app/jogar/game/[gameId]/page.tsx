import { Suspense } from 'react';

import { LiveGameScreen } from '@game/screens/liveGameScreen/liveGameScreen';

export default function LiveGamePage() {
  return (
    <Suspense>
      <LiveGameScreen />
    </Suspense>
  );
}
