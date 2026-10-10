import { Suspense } from 'react';

import { EntryScreen } from '@game/screens/entryScreen/entryScreen';

export default function GameEntryPage() {
  return (
    <Suspense>
      <EntryScreen />
    </Suspense>
  );
}
