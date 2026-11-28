import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { markShown, wasShown } from './shownReads';

export function useFreshCentral(readId: string): { restored: boolean } {
  const router = useRouter();
  const [restoredId, setRestoredId] = useState<string | null>(null);

  useEffect(() => {
    if (wasShown(readId)) {
      // The back button re-shows Next's hidden Activity with its old read: effects run again, no render.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRestoredId(readId);
      router.refresh();
      return;
    }
    markShown(readId);
  }, [readId, router]);

  return { restored: restoredId === readId };
}
