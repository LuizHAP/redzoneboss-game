import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RankingSwitch } from './rankingSwitch';

const setRankingVisibility = vi.fn();
vi.mock('@game/server/actions/setRankingVisibility', () => ({
  setRankingVisibility: (input: unknown) => setRankingVisibility(input),
}));

beforeEach(() => {
  setRankingVisibility.mockReset();
});

describe('the coach ranking switch on the profile', () => {
  it('shows the current choice as an accessible switch', () => {
    render(<RankingSwitch visible />);

    const toggle = screen.getByRole('switch', { name: 'Coach ranking' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle).toHaveTextContent('Visible');
  });

  it('hides the player and saves the choice', async () => {
    setRankingVisibility.mockResolvedValue({ ok: true, data: { visible: false } });
    render(<RankingSwitch visible />);

    await userEvent.click(screen.getByRole('switch'));

    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('switch')).toHaveTextContent('Hidden');
    await waitFor(() => expect(setRankingVisibility).toHaveBeenCalledWith({ visible: false }));
  });

  it('shows the player again from the hidden state', async () => {
    setRankingVisibility.mockResolvedValue({ ok: true, data: { visible: true } });
    render(<RankingSwitch visible={false} />);

    await userEvent.click(screen.getByRole('switch'));

    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
    await waitFor(() => expect(setRankingVisibility).toHaveBeenCalledWith({ visible: true }));
  });

  it('goes back to the earlier choice and says so when the save fails', async () => {
    setRankingVisibility.mockResolvedValue({ ok: false, error: 'failed' });
    render(<RankingSwitch visible />);

    await userEvent.click(screen.getByRole('switch'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not change your ranking visibility. Try again.'
    );
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  });

  it('shows the refusal message the server gave', async () => {
    setRankingVisibility.mockResolvedValue({ ok: false, error: 'not_allowed', message: 'Nope' });
    render(<RankingSwitch visible />);

    await userEvent.click(screen.getByRole('switch'));

    expect(await screen.findByRole('alert')).toHaveTextContent('Nope');
  });
});
