import * as React from 'react';

// The pinned bar is 62 px below Tailwind's sm breakpoint and 58 px from it up.
const QUERY = '(min-width: 640px)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

export function useLeaderBarHeight(): number {
  const wide = React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
  return wide ? 58 : 62;
}
