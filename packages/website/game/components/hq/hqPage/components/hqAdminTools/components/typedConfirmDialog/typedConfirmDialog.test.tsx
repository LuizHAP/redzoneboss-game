import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TypedConfirmDialog } from './typedConfirmDialog';
import { adminTools } from '../../adminTools';

const run = vi.fn();
const onOpenChange = vi.fn();
const onDone = vi.fn();

function renderDialog(username = 'coachluiz') {
  return render(
    <TypedConfirmDialog
      tool={adminTools[0]!}
      username={username}
      open
      onOpenChange={onOpenChange}
      run={run}
      onDone={onDone}
    />
  );
}

const confirm = () => screen.getByRole('button', { name: 'Delete my career' });
const field = () => screen.getByLabelText('Type your username to confirm');

beforeEach(() => {
  vi.clearAllMocks();
  run.mockResolvedValue({ ok: true, data: null });
});

describe('the typed confirmation', () => {
  it('shows what is deleted, what stays and that it cannot be undone', () => {
    renderDialog();

    expect(screen.getByText(/This cannot be undone/)).toBeInTheDocument();
    expect(screen.getByText('Deleted for good')).toBeInTheDocument();
    expect(screen.getByText('Seasons, games and stats')).toBeInTheDocument();
    expect(screen.getByText('Stays')).toBeInTheDocument();
    expect(screen.getByText('Your account, username and admin access')).toBeInTheDocument();
  });

  it('keeps the confirm button off until the whole username is typed, in the same case', async () => {
    const user = userEvent.setup();
    renderDialog();
    expect(confirm()).toBeDisabled();

    await user.type(field(), 'coach');
    expect(confirm()).toBeDisabled();

    await user.clear(field());
    await user.type(field(), 'COACHLUIZ');
    expect(confirm()).toBeDisabled();

    await user.clear(field());
    await user.type(field(), '  coachluiz ');
    expect(confirm()).toBeEnabled();
  });

  it('never confirms an empty field when the account has no username', async () => {
    const user = userEvent.setup();
    renderDialog('');

    expect(confirm()).toBeDisabled();
    await user.type(field(), '   ');
    expect(confirm()).toBeDisabled();
    await user.click(confirm());

    expect(run).not.toHaveBeenCalled();
  });

  it('runs once and moves on when it works', async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.type(field(), 'coachluiz');

    await user.click(confirm());

    expect(run).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('shows the busy state and runs nothing on a second click', async () => {
    const user = userEvent.setup();
    run.mockReturnValue(new Promise(() => undefined));
    renderDialog();
    await user.type(field(), 'coachluiz');

    await user.click(confirm());
    await user.click(screen.getByRole('button', { name: 'Deleting...' }));

    expect(run).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('closes on Cancel, the close button and Escape without running anything', async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.type(field(), 'coachluiz');

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.keyboard('{Escape}');

    expect(onOpenChange).toHaveBeenCalledTimes(3);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(run).not.toHaveBeenCalled();
  });

  it('ignores Cancel and Escape while the delete runs', async () => {
    const user = userEvent.setup();
    run.mockReturnValue(new Promise(() => undefined));
    renderDialog();
    await user.type(field(), 'coachluiz');
    await user.click(confirm());

    await user.keyboard('{Escape}');

    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("keeps the dialog open with the action's message when it fails", async () => {
    const user = userEvent.setup();
    run.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'There is no career to restart',
    });
    renderDialog();
    await user.type(field(), 'coachluiz');

    await user.click(confirm());

    expect(await screen.findByRole('alert')).toHaveTextContent('There is no career to restart');
    expect(onDone).not.toHaveBeenCalled();
    expect(confirm()).toBeEnabled();
  });

  it('says something went wrong when the failure has no message', async () => {
    const user = userEvent.setup();
    run.mockResolvedValue({ ok: false, error: 'failed' });
    renderDialog();
    await user.type(field(), 'coachluiz');

    await user.click(confirm());

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Try again.');
  });
});
