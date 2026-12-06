import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AiDecidesSwitch } from './aiDecidesSwitch';

describe('AiDecidesSwitch', () => {
  it('names the switch and says what it does', () => {
    render(<AiDecidesSwitch enabled={false} onToggle={vi.fn()} />);

    expect(screen.getByRole('button', { name: /IA decide/ })).toBeInTheDocument();
    expect(screen.getByText('O técnico decide as 4ª descidas por você')).toBeInTheDocument();
  });

  it('reports on and off through aria-pressed', () => {
    const { rerender } = render(<AiDecidesSwitch enabled={false} onToggle={vi.fn()} />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');

    rerender(<AiDecidesSwitch enabled onToggle={vi.fn()} />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('toggles on a click', () => {
    const onToggle = vi.fn();
    render(<AiDecidesSwitch enabled={false} onToggle={onToggle} />);

    fireEvent.click(screen.getByRole('button'));

    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
