import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LeagueInviteCard } from './leagueInviteCard';

describe('the league invite card', () => {
  it('shows the code and the invite link and copies them', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<LeagueInviteCard name="Os Amigos" code="K7M4QX9P" groupId="g-1" />);

    expect(screen.getByText(/Liga criada/)).toBeInTheDocument();
    expect(screen.getByDisplayValue('K7M4QX9P')).toBeInTheDocument();
    expect((screen.getByLabelText('Link do convite') as HTMLInputElement).value).toContain(
      'K7M4QX9P'
    );
    fireEvent.click(screen.getAllByRole('button', { name: 'Copiar' })[0]!);

    expect(writeText).toHaveBeenCalledWith('K7M4QX9P');
  });
});
