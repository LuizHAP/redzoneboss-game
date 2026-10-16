import * as React from 'react';

export interface ElementSize {
  width: number;
  height: number;
}

/** An element's size in px, kept as it resizes; `fallback` until it has a layout (as in tests). */
export function useElementSize<T extends Element>(
  fallback: ElementSize
): [React.RefObject<T | null>, ElementSize] {
  const ref = React.useRef<T>(null);
  const [size, setSize] = React.useState(fallback);

  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      setSize((previous) =>
        previous.width === width && previous.height === height ? previous : { width, height }
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, size];
}
