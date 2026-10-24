import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FlagsScreen } from './flagsScreen';

const setFeatureFlag = vi.fn();
vi.mock('@admin/server/actions/setFeatureFlag', () => ({
  setFeatureFlag: (input: unknown) => setFeatureFlag(input),
}));

const GAME_ON = { key: 'game', enabled: true, updatedAt: '2026-10-24T17:02:00Z' };

describe('the feature flags screen', () => {
  beforeEach(() => {
    setFeatureFlag.mockReset().mockResolvedValue({ ok: true, data: {} });
  });

  it('shows each flag with its name, state and last change', () => {
    render(<FlagsScreen flags={[GAME_ON, { ...GAME_ON, key: 'beta', enabled: false }]} />);

    expect(screen.getByRole('switch', { name: 'Jogo aberto' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
    expect(screen.getByRole('switch', { name: 'beta' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('Ligada')).toBeInTheDocument();
    expect(screen.getAllByText(/Alterada em 24 de out\., 14:02/)).toHaveLength(2);
  });

  it('asks before turning the game off, and turns it off on confirmation', async () => {
    const user = userEvent.setup();
    render(<FlagsScreen flags={[GAME_ON]} />);

    await user.click(screen.getByRole('switch', { name: 'Jogo aberto' }));
    expect(setFeatureFlag).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Desligar o jogo?');

    await user.click(screen.getByRole('button', { name: 'Desligar o jogo' }));
    expect(setFeatureFlag).toHaveBeenCalledWith({ key: 'game', enabled: false });
  });

  it('keeps the game on when the confirmation is cancelled', async () => {
    const user = userEvent.setup();
    render(<FlagsScreen flags={[GAME_ON]} />);

    await user.click(screen.getByRole('switch', { name: 'Jogo aberto' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(setFeatureFlag).not.toHaveBeenCalled();
  });

  it('turns the game on without asking, and says when the change failed', async () => {
    setFeatureFlag.mockResolvedValue({ ok: false, error: 'failed' });
    const user = userEvent.setup();
    render(<FlagsScreen flags={[{ ...GAME_ON, enabled: false }]} />);

    await user.click(screen.getByRole('switch', { name: 'Jogo aberto' }));

    expect(setFeatureFlag).toHaveBeenCalledWith({ key: 'game', enabled: true });
    expect(await screen.findByRole('status')).toHaveTextContent('Não deu para mudar a flag.');
  });
});
