import * as React from 'react';

import type { PauseMenuTrigger } from './useBroadcastUiState';

import { trackEvent } from '@/lib/analytics/trackEvent';

export function usePauseMenuOpenedEvent(
  showPauseModal: boolean,
  trigger: React.RefObject<PauseMenuTrigger>
) {
  React.useEffect(() => {
    if (showPauseModal) trackEvent('live_pause_menu_opened', { trigger: trigger.current });
  }, [showPauseModal, trigger]);
}
