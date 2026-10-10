import { Suspense } from 'react';

import { ScheduleScreen } from '@game/screens/scheduleScreen/scheduleScreen';

export default function SchedulePage() {
  return (
    <Suspense>
      <ScheduleScreen />
    </Suspense>
  );
}
