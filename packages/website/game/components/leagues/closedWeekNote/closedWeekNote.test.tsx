import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ClosedWeekNote } from './closedWeekNote';

const seats = [
  { username: 'ana', teamId: 'team-gb', you: true, ready: true, outOfPlayoffs: false },
  { username: 'bia', teamId: 'team-kc', you: false, ready: false, outOfPlayoffs: false },
  { username: 'caio', teamId: 'team-sf', you: false, ready: false, outOfPlayoffs: false },
];
const close = (via: 'all_ready' | 'deadline' | 'owner', aiTeamIds: string[] = []) => ({
  week: 3,
  via,
  aiTeamIds,
  closedAt: 'x',
});

describe('the closed week note', () => {
  it.each([
    ['all_ready', 'Todos prontos.'],
    ['deadline', 'Prazo vencido.'],
    ['owner', 'Fechada pelo dono.'],
  ] as const)('says %s', (via, text) => {
    render(<ClosedWeekNote close={close(via)} seats={seats} />);

    expect(screen.getByTestId('closed-week-note')).toHaveTextContent(text);
  });

  it('names the humans the AI played for', () => {
    render(<ClosedWeekNote close={close('deadline', ['team-kc', 'team-sf'])} seats={seats} />);

    expect(screen.getByTestId('closed-week-note')).toHaveTextContent(
      'Prazo vencido. A IA jogou por bia, caio.'
    );
  });

  it('renders nothing before any week closed', () => {
    const { container } = render(<ClosedWeekNote close={null} seats={seats} />);

    expect(container).toBeEmptyDOMElement();
  });
});
