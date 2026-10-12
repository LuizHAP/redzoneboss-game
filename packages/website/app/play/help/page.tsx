import { Suspense } from 'react';

import { HelpScreen } from '@game/screens/helpScreen/helpScreen';

export default function HelpPage() {
  return (
    <Suspense>
      <HelpScreen />
    </Suspense>
  );
}
