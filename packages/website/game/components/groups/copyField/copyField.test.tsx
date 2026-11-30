import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CopyField } from './copyField';

const writeText = vi.fn();

beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('CopyField', () => {
  it('names the field by its label and shows the value', () => {
    render(<CopyField label="Código do grupo" value="K7M4QX9P" />);

    expect(screen.getByLabelText('Código do grupo')).toHaveValue('K7M4QX9P');
  });

  it('offers Copiar, then Copiado once the value is on the clipboard, then Copiar again', async () => {
    vi.useFakeTimers();
    render(<CopyField label="Código do grupo" value="K7M4QX9P" />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copiar' }));
    });

    expect(writeText).toHaveBeenCalledWith('K7M4QX9P');
    expect(screen.getByRole('button', { name: 'Copiado' })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeInTheDocument();
  });

  it('selects the text for the person to copy when the clipboard refuses', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    render(<CopyField label="Link do convite" value="https://x.test/group/K7M4QX9P" />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copiar' }));
    });

    const field = screen.getByLabelText<HTMLInputElement>('Link do convite');
    expect(field.selectionStart).toBe(0);
    expect(field.selectionEnd).toBe(field.value.length);
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeInTheDocument();
  });

  it('keeps the button at least 44 px tall', () => {
    render(<CopyField label="Código do grupo" value="K7M4QX9P" />);

    expect(screen.getByRole('button', { name: 'Copiar' }).className).toMatch(/\bh-11\b/);
    expect(screen.getByLabelText('Código do grupo').className).toMatch(/\bh-11\b/);
  });
});
