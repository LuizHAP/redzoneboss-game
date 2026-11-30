import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GuidedGameOverlay } from './guidedGameOverlay';

import { GUIDED_GAME_STEPS } from '@game/lib/guidedGame/guidedGameSteps';

const RECTS = {
  snap: { top: 600, left: 900, width: 76, height: 36 },
  play_call: { top: 610, left: 40, width: 500, height: 24 },
  fourth_down: { top: 70, left: 600, width: 80, height: 20 },
  speed: { top: 600, left: 1100, width: 60, height: 36 },
};

const placeTargets = () => {
  for (const [value, rect] of Object.entries(RECTS)) {
    const element = document.createElement('span');
    element.setAttribute('data-guided-game-target', value);
    element.getBoundingClientRect = () => ({ ...rect }) as DOMRect;
    document.body.append(element);
  }
};

const renderStep = (stepNumber: number) => {
  const handlers = { onNext: vi.fn(), onBack: vi.fn(), onSkip: vi.fn() };
  const view = render(
    <GuidedGameOverlay
      step={GUIDED_GAME_STEPS[stepNumber - 1]!}
      stepNumber={stepNumber}
      stepsTotal={4}
      {...handlers}
    />
  );
  return { ...view, ...handlers };
};

describe('the guided game overlay', () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    Element.prototype.scrollIntoView = scrollIntoView;
    placeTargets();
  });

  afterEach(() => {
    document.body.innerHTML = '';
    scrollIntoView.mockReset();
    delete (Element.prototype as Partial<Element>).scrollIntoView;
  });

  it.each([1, 2, 3, 4])('shows step %i with its place, title, text and buttons', (n) => {
    const step = GUIDED_GAME_STEPS[n - 1]!;
    renderStep(n);

    const dialog = screen.getByRole('dialog', { name: step.title });
    expect(dialog).toHaveTextContent(`${n} de 4`);
    expect(dialog).toHaveAccessibleDescription(step.text);
    expect(screen.getByRole('button', { name: 'Pular' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Voltar' }) !== null).toBe(n > 1);
    expect(screen.getByRole('button', { name: n === 4 ? 'Jogar' : 'Próximo' })).toBeVisible();
  });

  it('outlines the lit element with its padding and scrolls it into view on each step', () => {
    const { rerender, onNext, onBack, onSkip } = renderStep(1);
    const { top, left, width, height } = screen.getByTestId('guided-game-outline').style;
    expect({ top, left, width, height }).toEqual({
      top: '594px',
      left: '894px',
      width: '88px',
      height: '48px',
    });

    rerender(
      <GuidedGameOverlay
        step={GUIDED_GAME_STEPS[2]!}
        stepNumber={3}
        stepsTotal={4}
        onNext={onNext}
        onBack={onBack}
        onSkip={onSkip}
      />
    );
    expect(screen.getByTestId('guided-game-outline').style.top).toBe('64px');
    const scrolled = scrollIntoView.mock.contexts.map((element) =>
      (element as Element).getAttribute('data-guided-game-target')
    );
    expect(scrolled).toEqual(['snap', 'fourth_down']);
  });

  it('calls next, back and next again from Próximo, Voltar and Jogar', () => {
    const second = renderStep(2);
    fireEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(second.onNext).toHaveBeenCalledOnce();
    expect(second.onBack).toHaveBeenCalledOnce();
    second.unmount();

    const fourth = renderStep(4);
    fireEvent.click(screen.getByRole('button', { name: 'Jogar' }));
    expect(fourth.onNext).toHaveBeenCalledOnce();
  });

  it('takes the focus to its primary button and gives it back when it closes', () => {
    const before = document.createElement('button');
    document.body.append(before);
    before.focus();

    const { unmount } = renderStep(2);
    expect(screen.getByRole('button', { name: 'Próximo' })).toHaveFocus();

    unmount();
    expect(before).toHaveFocus();
  });

  it('keeps Tab inside the card', () => {
    renderStep(2);
    const primary = screen.getByRole('button', { name: 'Próximo' });
    const skip = screen.getByRole('button', { name: 'Pular' });

    fireEvent.keyDown(primary, { key: 'Tab' });
    expect(skip).toHaveFocus();

    fireEvent.keyDown(skip, { key: 'Tab', shiftKey: true });
    expect(primary).toHaveFocus();
  });

  it('centres the card with a plain dim when the step has no element, and goes on', () => {
    document.body.innerHTML = '';
    const { onNext } = renderStep(3);

    expect(screen.queryByTestId('guided-game-outline')).not.toBeInTheDocument();
    const dialog = screen.getByRole('dialog', { name: 'O 4th down' });
    expect(dialog.dataset.side).toBe('centre');
    expect(dialog.style.left).toBe(`${(window.innerWidth - 360) / 2}px`);
    fireEvent.click(screen.getByRole('button', { name: 'Próximo' }));
    expect(onNext).toHaveBeenCalledOnce();
  });

  it('skips on Pular and on ESC', () => {
    const { onSkip } = renderStep(2);

    fireEvent.click(screen.getByRole('button', { name: 'Pular' }));
    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onSkip).toHaveBeenCalledTimes(2);
  });

  it('locks the page scroll while open and gives it back on close', () => {
    document.documentElement.style.overflow = 'auto';
    const { unmount } = renderStep(1);

    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(screen.getByTestId('guided-game-overlay')).toHaveClass(
      'touch-none',
      'overscroll-contain'
    );

    unmount();
    expect(document.documentElement.style.overflow).toBe('auto');
    document.documentElement.style.overflow = '';
  });

  it('stops the scroll keys outside the card but keeps Space on a card button', () => {
    renderStep(2);
    const keyDown = (target: EventTarget, key: string) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    };

    (document.activeElement as HTMLElement).blur();
    for (const key of [' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End']) {
      expect(keyDown(document.body, key)).toBe(true);
    }
    expect(keyDown(screen.getByRole('button', { name: 'Próximo' }), ' ')).toBe(false);
    expect(keyDown(screen.getByRole('button', { name: 'Próximo' }), 'Enter')).toBe(false);
  });

  it('places the card again when the window is resized, with the same target', () => {
    document.body.innerHTML = '';
    renderStep(1);
    const dialog = screen.getByRole('dialog');
    expect(dialog.style.width).toBe('360px');

    act(() => {
      Object.assign(window, { innerWidth: 390, innerHeight: 844 });
      window.dispatchEvent(new Event('resize'));
    });

    expect(dialog.style.width).toBe('366px');
    expect(dialog.style.left).toBe('12px');
    Object.assign(window, { innerWidth: 1024, innerHeight: 768 });
  });
});
