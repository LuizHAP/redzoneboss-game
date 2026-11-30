import * as React from 'react';

/** Keeps the page from scrolling while mounted; scrolling from code still works. */
export function useScrollLock(): void {
  React.useLayoutEffect(() => {
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, []);
}
