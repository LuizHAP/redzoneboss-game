import * as React from 'react';

const SCROLL_KEYS = new Set([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']);

/** ESC skips the guided game, Tab stays inside its card, the page does not scroll under it, and
 * focus goes back where it was after. */
export function useGuidedGameKeys(
  containerRef: React.RefObject<HTMLElement | null>,
  onSkip: () => void
): void {
  const onSkipRef = React.useRef(onSkip);
  React.useEffect(() => {
    onSkipRef.current = onSkip;
  });

  // A layout effect, so the focus is saved before the card moves it to its primary button.
  React.useLayoutEffect(() => {
    const previous = document.activeElement;
    return () => {
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onSkipRef.current();
        return;
      }
      if (SCROLL_KEYS.has(event.key)) {
        // Space keeps its native click on a card button; anywhere else it would scroll the page.
        const onCardButton =
          event.target instanceof HTMLButtonElement &&
          containerRef.current?.contains(event.target) === true;
        if (!(event.key === ' ' && onCardButton)) event.preventDefault();
        return;
      }
      if (event.key !== 'Tab') return;
      const buttons = Array.from(containerRef.current?.querySelectorAll('button') ?? []);
      const first = buttons[0];
      const last = buttons.at(-1);
      if (first === undefined || last === undefined) return;
      const active = document.activeElement;
      const inside = active !== null && buttons.includes(active as HTMLButtonElement);
      if (event.shiftKey && (active === first || !inside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !inside)) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [containerRef]);
}
