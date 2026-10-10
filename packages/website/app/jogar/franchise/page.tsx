import { Suspense } from 'react';

import { FranchiseScreen } from '@game/screens/franchiseScreen/franchiseScreen';

export default function FranchisePage() {
  return (
    <Suspense>
      <FranchiseScreen />
    </Suspense>
  );
}
