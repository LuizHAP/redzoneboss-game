import { useEffect, useState } from 'react';

/**
 * Whether a row's place in a scroll box has no part in view once the pinned bar at the bottom is
 * left out. Null until the observer first reports; false with no row.
 */
export function useRowOutOfView(
  scroller: HTMLElement | null,
  row: HTMLElement | null,
  bottomInsetPx: number
): boolean | null {
  const [outOfView, setOutOfView] = useState<boolean | null>(null);

  useEffect(() => {
    if (scroller === null || row === null) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const latest = entries.at(-1);
        if (latest !== undefined) setOutOfView(!latest.isIntersecting);
      },
      { root: scroller, rootMargin: `0px 0px -${bottomInsetPx}px 0px` }
    );
    observer.observe(row);
    return () => observer.disconnect();
  }, [scroller, row, bottomInsetPx]);

  return row === null ? false : outOfView;
}
