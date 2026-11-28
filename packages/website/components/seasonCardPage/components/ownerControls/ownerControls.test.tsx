// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OwnerControls } from './ownerControls';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('next/font/google', () => ({
  Barlow: () => ({ variable: '__variable_barlow' }),
  Oswald: () => ({ variable: '__variable_oswald' }),
}));
const deleteSeasonCard = vi.fn();
vi.mock('@game/server/actions/seasonCard/deleteSeasonCard', () => ({
  deleteSeasonCard: (input: unknown) => deleteSeasonCard(input),
}));

const ID = 'k3Vx9_aB-0zQwErTyUiq2L';

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("the card owner's controls on the card's page", () => {
  it('offers the owner the downloads, the link and the delete, in Portuguese', () => {
    render(<OwnerControls cardId={ID} year={2026} />);

    expect(screen.getByText('SÓ VOCÊ VÊ ISTO')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Baixar quadrado' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Baixar stories' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copiar link' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apagar card' })).toBeTruthy();
  });

  it("counts the shares as made from the card's page", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(<OwnerControls cardId={ID} year={2026} />);

    const square = screen.getByRole('link', { name: 'Baixar quadrado' });
    square.addEventListener('click', (event) => event.preventDefault());
    await user.click(square);
    await user.click(screen.getByRole('button', { name: 'Copiar link' }));

    expect(vi.mocked(trackEvent).mock.calls).toEqual([
      ['card_shared', { card_id: ID, method: 'download', format: 'square', place: 'card_page' }],
      ['card_shared', { card_id: ID, method: 'copy_link', format: null, place: 'card_page' }],
    ]);
  });

  it('deletes the card from its page after the owner confirms', async () => {
    const user = userEvent.setup();
    deleteSeasonCard.mockResolvedValue({ ok: true, data: { deleted: true } });
    render(<OwnerControls cardId={ID} year={2026} />);

    await user.click(screen.getByRole('button', { name: 'Apagar card' }));
    const dialog = screen.getByRole('dialog', { name: 'Apagar este card?' });
    await user.click(within(dialog).getByRole('button', { name: 'Apagar card' }));

    expect(deleteSeasonCard).toHaveBeenCalledWith({ cardId: ID, place: 'card_page' });
  });

  it("draws the confirmation in the site's dark colours and fonts, outside the page's shell", async () => {
    const user = userEvent.setup();
    render(<OwnerControls cardId={ID} year={2026} />);

    await user.click(screen.getByRole('button', { name: 'Apagar card' }));
    const dialog = screen.getByRole('dialog', { name: 'Apagar este card?' });

    expect(dialog.className).toContain('__variable_oswald');
    expect(dialog.className).toContain('__variable_barlow');
    expect(dialog.className).toContain('bg-site-surface');
    expect(within(dialog).getByRole('button', { name: 'Cancelar' }).className).toContain(
      'text-site-text'
    );
  });

  it('says a refusal in Portuguese', async () => {
    const user = userEvent.setup();
    deleteSeasonCard.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'This card is not yours',
    });
    render(<OwnerControls cardId={ID} year={2026} />);

    await user.click(screen.getByRole('button', { name: 'Apagar card' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Apagar card' })
    );

    expect((await screen.findByRole('alert')).textContent).toBe('Este card não é seu.');
  });
});
