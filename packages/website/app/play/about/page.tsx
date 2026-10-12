import { Suspense } from 'react';

import { AboutScreen } from '@game/screens/aboutScreen/aboutScreen';

export default function AboutPage() {
  return (
    <Suspense>
      <AboutScreen />
    </Suspense>
  );
}
