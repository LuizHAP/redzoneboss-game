import { Suspense } from 'react';

import { DashboardScreen } from '@game/screens/dashboardScreen/dashboardScreen';

export default function DashboardPage() {
  return (
    <Suspense>
      <DashboardScreen />
    </Suspense>
  );
}
