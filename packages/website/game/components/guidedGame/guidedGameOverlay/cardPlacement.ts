import type { CardPlacement, CardPlacementInput } from './types';

const DESKTOP_WIDTH = 360;
const PHONE_BELOW = 640;
const MARGIN = 12;
const GAP = 14;
const ARROW_INSET = 16;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Where the step card goes: next to the lit element when it fits, always inside the viewport. */
export function cardPlacement({ target, card, viewport }: CardPlacementInput): CardPlacement {
  const width =
    viewport.width < PHONE_BELOW
      ? viewport.width - 2 * MARGIN
      : Math.min(DESKTOP_WIDTH, viewport.width - 2 * MARGIN);
  const maxTop = Math.max(MARGIN, viewport.height - MARGIN - card.height);

  if (target === null) {
    return {
      top: Math.max(MARGIN, (viewport.height - card.height) / 2),
      left: (viewport.width - width) / 2,
      width,
      arrowLeft: null,
      side: 'centre',
    };
  }

  const below = target.top + target.height + GAP;
  const above = target.top - GAP - card.height;
  let top: number;
  let side: CardPlacement['side'];
  if (below + card.height <= viewport.height - MARGIN) {
    top = below;
    side = 'below';
  } else if (above >= MARGIN) {
    top = above;
    side = 'above';
  } else {
    top = below;
    side = 'below';
  }
  // A lit element scrolled out of view must not take the card, and its buttons, with it.
  top = clamp(top, MARGIN, maxTop);

  const centre = target.left + target.width / 2;
  const left = clamp(centre - width / 2, MARGIN, viewport.width - MARGIN - width);
  const arrowLeft = clamp(centre - left, ARROW_INSET, width - ARROW_INSET);

  return { top, left, width, arrowLeft, side };
}
