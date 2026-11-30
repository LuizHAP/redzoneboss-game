import { describe, expect, it } from 'vitest';

import { cardPlacement } from './cardPlacement';

const CARD = { height: 210 };
const MARGIN = 12;

const inside = (
  placement: ReturnType<typeof cardPlacement>,
  viewport: { width: number; height: number }
) => {
  expect(placement.left).toBeGreaterThanOrEqual(MARGIN);
  expect(placement.top).toBeGreaterThanOrEqual(MARGIN);
  expect(placement.left + placement.width).toBeLessThanOrEqual(viewport.width - MARGIN);
  expect(placement.top + CARD.height).toBeLessThanOrEqual(viewport.height - MARGIN);
};

describe('placing the guided game card', () => {
  const desktop = { width: 1280, height: 800 };

  it('sits below a target near the top, its arrow at the target centre', () => {
    const target = { top: 80, left: 600, width: 80, height: 40 };

    const placement = cardPlacement({ target, card: CARD, viewport: desktop });

    expect(placement.side).toBe('below');
    expect(placement.top).toBe(target.top + target.height + 14);
    expect(placement.width).toBe(360);
    expect(placement.left + placement.arrowLeft!).toBe(target.left + target.width / 2);
  });

  it('sits above a target near the bottom', () => {
    const target = { top: 700, left: 600, width: 80, height: 40 };

    const placement = cardPlacement({ target, card: CARD, viewport: desktop });

    expect(placement.side).toBe('above');
    expect(placement.top + CARD.height).toBe(target.top - 14);
  });

  it.each([
    { width: 360, height: 640 },
    { width: 390, height: 844 },
    { width: 430, height: 932 },
  ])('keeps the card inside a $width × $height phone wherever the target is', (viewport) => {
    const targets = [
      { top: 20, left: 4, width: 60, height: 36 },
      { top: viewport.height / 2 - 20, left: viewport.width - 70, width: 60, height: 40 },
      { top: viewport.height - 60, left: viewport.width / 2, width: 120, height: 44 },
      { top: 200, left: 0, width: viewport.width, height: viewport.height - 260 },
    ];
    for (const target of targets) {
      const placement = cardPlacement({ target, card: CARD, viewport });

      expect(placement.width).toBe(viewport.width - 24);
      inside(placement, viewport);
      expect(placement.arrowLeft).toBeGreaterThanOrEqual(16);
      expect(placement.arrowLeft).toBeLessThanOrEqual(placement.width - 16);
    }
  });

  it.each([-400, 900, 1500])(
    'keeps the card inside a 390 × 844 phone when the lit element has scrolled to %i',
    (top) => {
      const viewport = { width: 390, height: 844 };
      const target = { top, left: 100, width: 120, height: 40 };

      inside(cardPlacement({ target, card: CARD, viewport }), viewport);
    }
  );

  it('centres the card with no arrow when the target is missing', () => {
    const placement = cardPlacement({ target: null, card: CARD, viewport: desktop });

    expect(placement).toEqual({
      top: (800 - CARD.height) / 2,
      left: (1280 - 360) / 2,
      width: 360,
      arrowLeft: null,
      side: 'centre',
    });
  });
});
