import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSeasonCardShare } from './useSeasonCardShare';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
const deleteSeasonCard = vi.fn();
vi.mock('@game/server/actions/seasonCard/deleteSeasonCard', () => ({
  deleteSeasonCard: (input: unknown) => deleteSeasonCard(input),
}));

const CARD = { id: 'k3Vx9_aB-0zQwErTyUiq2L', year: 2026 };
const writeText = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
});

describe('sharing a season card', () => {
  it('shares a link tagged with the card source and the season, on the current address', () => {
    const { result } = renderHook(() => useSeasonCardShare(CARD, 'central'));

    expect(result.current.shareUrl).toBe(
      `${window.location.origin}/card/${CARD.id}?utm_source=card&utm_medium=share&utm_campaign=season-2026`
    );
  });

  it('counts a copied link', async () => {
    writeText.mockResolvedValue(undefined);
    const { result } = renderHook(() => useSeasonCardShare(CARD, 'central'));

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.copyLink();
    });

    expect(outcome).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(result.current.shareUrl);
    expect(trackEvent).toHaveBeenCalledWith('card_shared', {
      card_id: CARD.id,
      method: 'copy_link',
      format: null,
      place: 'central',
    });
  });

  it('counts nothing when the browser refuses the clipboard', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    const { result } = renderHook(() => useSeasonCardShare(CARD, 'card_page'));

    let outcome: string | undefined;
    await act(async () => {
      outcome = await result.current.copyLink();
    });

    expect(outcome).toBe('refused');
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it('counts a download with its format', () => {
    const { result } = renderHook(() => useSeasonCardShare(CARD, 'card_page'));

    result.current.trackDownload('story');

    expect(trackEvent).toHaveBeenCalledWith('card_shared', {
      card_id: CARD.id,
      method: 'download',
      format: 'story',
      place: 'card_page',
    });
  });

  it('deletes the card from where the coach is, holding while it runs', async () => {
    let finish: (value: unknown) => void = () => {};
    deleteSeasonCard.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { result } = renderHook(() => useSeasonCardShare(CARD, 'card_page'));

    let answer: Promise<unknown> = Promise.resolve();
    act(() => {
      answer = result.current.deleteCard();
    });

    expect(result.current.isDeleting).toBe(true);
    expect(deleteSeasonCard).toHaveBeenCalledWith({ cardId: CARD.id, place: 'card_page' });
    await act(async () => {
      finish({ ok: true, data: { deleted: true } });
      await answer;
    });
    await waitFor(() => expect(result.current.isDeleting).toBe(false));
    await expect(answer).resolves.toEqual({ ok: true, data: { deleted: true } });
  });
});
