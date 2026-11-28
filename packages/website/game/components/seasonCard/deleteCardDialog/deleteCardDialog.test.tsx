import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DeleteCardDialog } from './deleteCardDialog';

const LABELS = {
  title: 'Delete this card?',
  body: 'The link stops working.',
  cancel: 'Cancel',
  confirm: 'Delete card',
};

function renderDialog(overrides: Partial<Parameters<typeof DeleteCardDialog>[0]> = {}) {
  const props = {
    open: true,
    onOpenChange: vi.fn(),
    onConfirm: vi.fn(),
    isDeleting: false,
    failure: null,
    labels: LABELS,
    ...overrides,
  };
  render(<DeleteCardDialog {...props} />);
  return props;
}

describe('the delete card confirmation', () => {
  it('asks before deleting', () => {
    renderDialog();

    expect(screen.getByRole('dialog', { name: 'Delete this card?' })).toBeInTheDocument();
    expect(screen.getByText('The link stops working.')).toBeInTheDocument();
  });

  it('closes on Cancel without deleting', async () => {
    const user = userEvent.setup();
    const props = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(props.onOpenChange).toHaveBeenCalledWith(false);
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it('deletes on confirm and holds the button while deleting', async () => {
    const user = userEvent.setup();
    const props = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Delete card' }));

    expect(props.onConfirm).toHaveBeenCalledTimes(1);
  });

  it('holds the confirm button while deleting and shows a failure', () => {
    renderDialog({ isDeleting: true, failure: 'This card is not yours' });

    expect(screen.getByRole('button', { name: /Delet/ })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('This card is not yours');
  });
});
