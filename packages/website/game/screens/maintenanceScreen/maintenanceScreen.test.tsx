import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { MaintenanceScreen } from './maintenanceScreen';

vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({ auth: { signOut: vi.fn() } }) }));

describe('the maintenance screen', () => {
  it('says the game is in maintenance and leads back to the site', () => {
    render(<MaintenanceScreen signedIn={false} />);

    expect(screen.getByRole('heading', { name: 'Jogo em manutenção' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao site' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('button', { name: 'Sair da conta' })).not.toBeInTheDocument();
  });

  it('lets a signed-in account sign out', () => {
    render(<MaintenanceScreen signedIn />);

    expect(screen.getByRole('button', { name: 'Sair da conta' })).toBeInTheDocument();
  });
});
