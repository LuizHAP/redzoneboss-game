import * as React from 'react';

import { cardPlacement } from './cardPlacement';
import { GuidedGameCard } from './components/guidedGameCard/guidedGameCard';
import type { GuidedGameOverlayProps } from './types';

import { useGuidedGameKeys } from '@game/hooks/useGuidedGameKeys/useGuidedGameKeys';
import { useGuidedTarget } from '@game/hooks/useGuidedTarget/useGuidedTarget';
import { useScrollLock } from '@game/hooks/useScrollLock/useScrollLock';

const PADDING = 6;
const RING = '0 0 0 3px #dc2626, 0 0 0 7px rgba(220,38,38,0.28)';

/** The guided first game over the live game: the dim, the lit element and the step's card. */
export function GuidedGameOverlay(props: GuidedGameOverlayProps) {
  const target = useGuidedTarget(props.step.id);
  const cardRef = React.useRef<HTMLDivElement>(null);
  const [cardHeight, setCardHeight] = React.useState(0);
  const [viewport, setViewport] = React.useState(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  useGuidedGameKeys(cardRef, props.onSkip);
  useScrollLock();

  React.useLayoutEffect(() => {
    const measure = () => {
      setCardHeight(cardRef.current?.offsetHeight ?? 0);
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, [props.stepNumber, target]);

  const placement = cardPlacement({ target, card: { height: cardHeight }, viewport });

  return (
    <div
      data-testid="guided-game-overlay"
      className="fixed inset-0 z-[70] touch-none overscroll-contain [--guided-dim:rgba(0,0,0,0.55)] dark:[--guided-dim:rgba(0,0,0,0.68)]"
    >
      {target === null ? (
        <div className="absolute inset-0 bg-[var(--guided-dim)]" />
      ) : (
        <div
          data-testid="guided-game-outline"
          className="pointer-events-none fixed rounded-lg motion-safe:transition-all motion-safe:duration-300"
          style={{
            top: target.top - PADDING,
            left: target.left - PADDING,
            width: target.width + 2 * PADDING,
            height: target.height + 2 * PADDING,
            boxShadow: `${RING}, 0 0 0 9999px var(--guided-dim)`,
          }}
        />
      )}
      <GuidedGameCard {...props} placement={placement} cardRef={cardRef} />
    </div>
  );
}
