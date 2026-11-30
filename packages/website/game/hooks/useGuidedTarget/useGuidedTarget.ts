import * as React from 'react';

import type { GuidedRect } from '@game/components/guidedGame/guidedGameOverlay/types';
import { usePrefersReducedMotion } from '@game/hooks/usePrefersReducedMotion/usePrefersReducedMotion';
import { GUIDED_GAME_TARGET } from '@game/lib/guidedGame/guidedGameSteps';
import type { GuidedGameStepId } from '@game/lib/guidedGame/types';

const elementsOf = (stepId: GuidedGameStepId) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[${GUIDED_GAME_TARGET}="${stepId}"]`));

function unionOf(elements: HTMLElement[]): GuidedRect | null {
  const rects = elements
    .map((element) => element.getBoundingClientRect())
    .filter((rect) => rect.width > 0 && rect.height > 0);
  if (rects.length === 0) return null;
  const top = Math.min(...rects.map((rect) => rect.top));
  const left = Math.min(...rects.map((rect) => rect.left));
  const bottom = Math.max(...rects.map((rect) => rect.top + rect.height));
  const right = Math.max(...rects.map((rect) => rect.left + rect.width));
  return { top, left, width: right - left, height: bottom - top };
}

const sameRect = (a: GuidedRect | null, b: GuidedRect | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height);

/** The area a step lights, scrolled into view and measured again as the page moves. */
export function useGuidedTarget(stepId: GuidedGameStepId): GuidedRect | null {
  const reduced = usePrefersReducedMotion();
  const [rect, setRect] = React.useState<GuidedRect | null>(() => unionOf(elementsOf(stepId)));

  React.useLayoutEffect(() => {
    const measure = () => {
      const next = unionOf(elementsOf(stepId));
      setRect((previous) => (sameRect(previous, next) ? previous : next));
    };
    elementsOf(stepId)[0]?.scrollIntoView({
      block: 'center',
      behavior: reduced ? 'auto' : 'smooth',
    });
    measure();
    const frame = requestAnimationFrame(measure);
    const options = { capture: true, passive: true };
    window.addEventListener('scroll', measure, options);
    window.addEventListener('resize', measure, options);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', measure, options);
      window.removeEventListener('resize', measure, options);
    };
  }, [stepId, reduced]);

  return rect;
}
