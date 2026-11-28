import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SeasonShareSection } from './seasonShareSection';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const createSeasonCard = vi.fn();
vi.mock('@game/server/actions/seasonCard/createSeasonCard', () => ({
  createSeasonCard: () => createSeasonCard(),
}));
const deleteSeasonCard = vi.fn();
vi.mock('@game/server/actions/seasonCard/deleteSeasonCard', () => ({
  deleteSeasonCard: (input: unknown) => deleteSeasonCard(input),
}));

const CARD = { id: 'k3Vx9_aB-0zQwErTyUiq2L', year: 2026 };

beforeEach(() => {
  vi.clearAllMocks();
});

describe('sharing the season from the Central', () => {
  it('tells the coach the card is public before offering to create it', () => {
    render(<SeasonShareSection card={null} />);

    expect(screen.getByText('Share your season')).toBeInTheDocument();
    expect(
      screen.getByText('The card shows your username and is public to anyone with its link.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create card' })).toBeEnabled();
  });

  it('creates the card once, the button held while it runs', async () => {
    const user = userEvent.setup();
    let finish: (value: unknown) => void = () => {};
    createSeasonCard.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<SeasonShareSection card={null} />);

    await user.click(screen.getByRole('button', { name: 'Create card' }));

    expect(screen.getByRole('button', { name: /Creat/ })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /Creat/ }));
    expect(createSeasonCard).toHaveBeenCalledTimes(1);
    finish({ ok: true, data: CARD });
    await waitFor(() => expect(screen.getByRole('button', { name: /Creat/ })).toBeEnabled());
  });

  it("shows the refusal's message and keeps the button", async () => {
    const user = userEvent.setup();
    createSeasonCard.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Too many cards today. Try again tomorrow.',
    });
    render(<SeasonShareSection card={null} />);

    await user.click(screen.getByRole('button', { name: 'Create card' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many cards today. Try again tomorrow.'
    );
    expect(screen.getByRole('button', { name: 'Create card' })).toBeEnabled();
  });

  it('sends a coach without a chosen username to choose it', async () => {
    const user = userEvent.setup();
    createSeasonCard.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Choose your username before creating a card',
      code: 'username_not_chosen',
    });
    render(<SeasonShareSection card={null} />);

    await user.click(screen.getByRole('button', { name: 'Create card' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Choose your username before creating a card'
    );
    expect(screen.getByRole('link', { name: 'Choose your username' })).toHaveAttribute(
      'href',
      '/play/username'
    );
  });

  it('shows the card with its link and the ways to share it', () => {
    render(<SeasonShareSection card={CARD} />);

    expect(screen.getByRole('img', { name: 'Your 2026 season card' })).toHaveAttribute(
      'src',
      `/card/${CARD.id}/image/square`
    );
    expect(screen.getByText(`${window.location.host}/card/k3Vx9…iq2L`)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Download square' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Download stories' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create card' })).not.toBeInTheDocument();
  });
});

describe('deleting the card from the Central', () => {
  it('asks first, and Cancel keeps the card', async () => {
    const user = userEvent.setup();
    render(<SeasonShareSection card={CARD} />);

    await user.click(screen.getByRole('button', { name: 'Delete card' }));

    expect(screen.getByRole('dialog', { name: 'Delete this card?' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'The link stops working: anyone who has it sees a page not found. You can create a new card afterwards.'
      )
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(deleteSeasonCard).not.toHaveBeenCalled();
    expect(screen.getByRole('img', { name: 'Your 2026 season card' })).toBeInTheDocument();
  });

  it('deletes the card once confirmed', async () => {
    const user = userEvent.setup();
    deleteSeasonCard.mockResolvedValue({ ok: true, data: { deleted: true } });
    render(<SeasonShareSection card={CARD} />);

    await user.click(screen.getByRole('button', { name: 'Delete card' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete card' })
    );

    expect(deleteSeasonCard).toHaveBeenCalledTimes(1);
    expect(deleteSeasonCard).toHaveBeenCalledWith({ cardId: CARD.id, place: 'central' });
  });

  it("shows the refusal's message", async () => {
    const user = userEvent.setup();
    deleteSeasonCard.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'This card is not yours',
    });
    render(<SeasonShareSection card={CARD} />);

    await user.click(screen.getByRole('button', { name: 'Delete card' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete card' })
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('This card is not yours');
  });
});
