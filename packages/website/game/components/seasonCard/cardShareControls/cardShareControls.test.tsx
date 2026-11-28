import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CardShareControls } from './cardShareControls';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const ID = 'k3Vx9_aB-0zQwErTyUiq2L';
const LABELS = {
  downloadSquare: 'Download square',
  downloadStory: 'Download stories',
  copyLink: 'Copy link',
  copied: 'Copied',
  copyFallback: 'Copy this link',
};

function renderControls() {
  render(<CardShareControls cardId={ID} year={2026} place="central" labels={LABELS} />);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('the card share controls', () => {
  it('downloads both sizes under their file names and counts each', async () => {
    const user = userEvent.setup();
    renderControls();

    const square = screen.getByRole('link', { name: 'Download square' });
    const story = screen.getByRole('link', { name: 'Download stories' });
    expect(square).toHaveAttribute('href', `/card/${ID}/image/square`);
    expect(square).toHaveAttribute('download', 'redzone-boss-temporada-2026-quadrado.png');
    expect(story).toHaveAttribute('href', `/card/${ID}/image/story`);
    expect(story).toHaveAttribute('download', 'redzone-boss-temporada-2026-stories.png');

    square.addEventListener('click', (event) => event.preventDefault());
    story.addEventListener('click', (event) => event.preventDefault());
    await user.click(square);
    await user.click(story);

    expect(vi.mocked(trackEvent).mock.calls).toEqual([
      ['card_shared', { card_id: ID, method: 'download', format: 'square', place: 'central' }],
      ['card_shared', { card_id: ID, method: 'download', format: 'story', place: 'central' }],
    ]);
  });

  it('says the link was copied', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    renderControls();

    await user.click(screen.getByRole('button', { name: 'Copy link' }));

    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('shows the link selected for copying by hand when the clipboard refuses, counting nothing', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    renderControls();

    await user.click(screen.getByRole('button', { name: 'Copy link' }));

    const field = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Copy this link' });
    expect(field.value).toBe(
      `${window.location.origin}/card/${ID}?utm_source=card&utm_medium=share&utm_campaign=season-2026`
    );
    expect(field).toHaveAttribute('readonly');
    expect(field).toHaveFocus();
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, field.value.length]);
    expect(trackEvent).not.toHaveBeenCalled();
  });
});
