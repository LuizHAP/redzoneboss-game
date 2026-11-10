import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PressAnswerList } from './pressAnswerList';

import { makePressView } from '@game/__tests__/mocks/pressView';

describe('the press answer list', () => {
  it('shows a button per answer with its tone and text, and no effect numbers', () => {
    render(
      <PressAnswerList answers={makePressView().answers} disabled={false} onAnswer={vi.fn()} />
    );

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(4);
    expect(buttons[0]).toHaveTextContent('Confident');
    expect(buttons[3]).toHaveTextContent('Evasive');
    expect(screen.queryAllByText(/^[+-]?\d+$/)).toEqual([]);
  });

  it('sends the tone of the button clicked', () => {
    const onAnswer = vi.fn();
    render(
      <PressAnswerList answers={makePressView().answers} disabled={false} onAnswer={onAnswer} />
    );

    fireEvent.click(screen.getByRole('button', { name: /Humble/ }));

    expect(onAnswer).toHaveBeenCalledWith('humble');
  });

  it('disables every button while an answer is on its way', () => {
    render(<PressAnswerList answers={makePressView().answers} disabled onAnswer={vi.fn()} />);

    screen.getAllByRole('button').forEach((button) => expect(button).toBeDisabled());
  });
});
