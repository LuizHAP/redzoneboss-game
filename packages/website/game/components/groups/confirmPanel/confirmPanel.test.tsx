import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ConfirmPanel } from './confirmPanel';

function renderPanel(overrides: Partial<Parameters<typeof ConfirmPanel>[0]> = {}) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  render(
    <ConfirmPanel
      title="Trocar o código do grupo?"
      body="O código e o link atuais param de funcionar na hora."
      confirmLabel="Trocar código"
      tone="primary"
      pending={false}
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...overrides}
    />
  );
  return { onConfirm, onCancel };
}

describe('ConfirmPanel', () => {
  it('is an alert dialog named by its title, with its text and both buttons', () => {
    renderPanel();

    const dialog = screen.getByRole('alertdialog', { name: 'Trocar o código do grupo?' });
    expect(dialog).toHaveTextContent('O código e o link atuais param de funcionar na hora.');
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trocar código' })).toBeInTheDocument();
  });

  it('moves focus into the dialog when it opens', () => {
    renderPanel();

    expect(screen.getByRole('alertdialog')).toContainElement(document.activeElement as HTMLElement);
  });

  it('confirms and cancels through its buttons, and cancels on Escape', () => {
    const { onConfirm, onCancel } = renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Trocar código' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it('disables both buttons while pending', () => {
    renderPanel({ pending: true });

    expect(screen.getByRole('button', { name: 'Trocar código' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  });

  it('uses the danger colour for a danger tone', () => {
    renderPanel({ tone: 'danger', confirmLabel: 'Remover' });

    expect(screen.getByRole('button', { name: 'Remover' }).className).toContain('bg-red-600');
  });
});
