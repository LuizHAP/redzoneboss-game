import type { GameLevelsView } from '@endzone/league/services/teamAggressiveness/types';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AggressivenessControl } from './aggressivenessControl';
import type { AggressivenessControlProps } from './types';

const levels = (
  home: GameLevelsView['home'] = { level: 'balanced', fixed: false }
): GameLevelsView => ({ home, away: { level: 'conservative', fixed: false } });

const control = (props: Partial<AggressivenessControlProps> = {}) => {
  const onChange = vi.fn();
  render(
    <AggressivenessControl
      aggressiveness={levels()}
      userSide="home"
      onChange={onChange}
      pendingChoice={null}
      error={null}
      canChange
      {...props}
    />
  );
  return onChange;
};
const radios = () => within(screen.getByRole('radiogroup')).getAllByRole('radio');

describe('AggressivenessControl', () => {
  it('offers the four choices in order', () => {
    control();

    expect(radios().map((radio) => radio.textContent)).toEqual([
      'Automático',
      'Conservador',
      'Equilibrado',
      'Agressivo',
    ]);
    expect(screen.getByTestId('aggressiveness-control')).toBeInTheDocument();
  });

  it('marks Automático as picked, in red, when nothing is fixed', () => {
    control();

    expect(radios().map((radio) => radio.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
      'false',
    ]);
    expect(radios()[0]).toHaveClass('bg-broadcast-live');
  });

  it('marks the fixed level as picked and shows the level in force on the status line', () => {
    control({ aggressiveness: levels({ level: 'aggressive', fixed: true }) });

    expect(radios()[3]).toHaveAttribute('aria-checked', 'true');
    expect(radios()[3]).toHaveClass('bg-broadcast-live');
    expect(screen.getByTestId('aggressiveness-current')).toHaveTextContent('Agora: Agressivo');
  });

  it('shows the level in force on Automático too', () => {
    control();

    expect(screen.getByTestId('aggressiveness-current')).toHaveTextContent('Agora: Equilibrado');
  });

  it('shows a pending choice as waiting while the level in force stays', () => {
    control({ pendingChoice: 'conservative' });

    expect(radios()[1]).toHaveAttribute('data-pending', 'true');
    expect(radios()[1]).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('aggressiveness-current')).toHaveTextContent('Agora: Equilibrado');
  });

  it('asks for the picked choice', () => {
    const onChange = control();

    fireEvent.click(radios()[2]!);

    expect(onChange).toHaveBeenCalledWith('balanced');
  });

  it('shows an error text', () => {
    control({ error: 'O jogo já terminou.' });

    expect(screen.getByRole('alert')).toHaveTextContent('O jogo já terminou.');
  });

  it('draws nothing for a spectator', () => {
    control({ userSide: null });

    expect(screen.queryByTestId('aggressiveness-control')).not.toBeInTheDocument();
  });

  it('is disabled before the kickoff, and says why', () => {
    const onChange = control({ canChange: false });

    for (const radio of radios()) expect(radio).toBeDisabled();
    fireEvent.click(radios()[1]!);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Disponível depois do pontapé inicial')).toBeInTheDocument();
  });

  it('draws the group on 2 columns under 560 px and 4 above, with 44 px targets', () => {
    control();

    expect(screen.getByRole('radiogroup')).toHaveClass('grid-cols-2', 'min-[560px]:grid-cols-4');
    expect(radios()[0]).toHaveClass('min-h-11');
  });
});
