import * as React from 'react';

import { readPlayerDevelopment } from '@game/server/actions/roster/readPlayerDevelopment';
import type { PlayerDevelopmentRead } from '@game/server/actions/roster/types';

export function usePlayerDevelopment(playerId: string | null, isOpen: boolean) {
  const [development, setDevelopment] = React.useState<PlayerDevelopmentRead | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    if (playerId === null || !isOpen) return;
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      try {
        const result = await readPlayerDevelopment({ playerId });
        if (!result.ok) throw new Error(result.message ?? result.error);
        if (!cancelled) setDevelopment(result.data);
      } catch (err) {
        console.error('Error fetching OVR data:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [playerId, isOpen]);

  return { development, isLoading };
}
