import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

// Empty on the server and on the first client render, so the page hydrates to the same markup.
export function useOrigin(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => ''
  );
}
