// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import NotFound from './not-found';

vi.mock('next/font/google', () => ({
  Barlow: () => ({ variable: 'font-barlow' }),
  Oswald: () => ({ variable: 'font-oswald' }),
}));

afterEach(cleanup);

describe('the not-found page', () => {
  it('says in Portuguese that the address does not exist', () => {
    render(<NotFound />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Página não encontrada');
    expect(screen.getByText('Este endereço não existe ou ainda não está aberto.')).toBeTruthy();
    expect(document.title).toBe('Página não encontrada | Redzone Boss');
  });

  it('leads back to the home page in the site’s look', () => {
    const { container } = render(<NotFound />);

    expect(screen.getByRole('link', { name: 'VOLTAR AO INÍCIO' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: 'Redzone Boss' }).getAttribute('href')).toBe('/');
    expect(container.querySelector('.site-shell')).not.toBeNull();
  });
});
