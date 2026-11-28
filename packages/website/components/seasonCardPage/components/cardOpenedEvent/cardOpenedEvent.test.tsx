// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CardOpenedEvent } from './cardOpenedEvent';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const ID = 'k3Vx9_aB-0zQwErTyUiq2L';

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("counting a season card's opening", () => {
  it('counts one opening by a visitor, even when the page renders again', () => {
    const { rerender } = render(<CardOpenedEvent cardId={ID} isOwner={false} signedIn={false} />);
    rerender(<CardOpenedEvent cardId={ID} isOwner={false} signedIn={false} />);

    expect(vi.mocked(trackEvent).mock.calls).toEqual([
      ['card_link_opened', { card_id: ID, is_owner: false, signed_in: false }],
    ]);
  });

  it("counts once under React's development double effect", () => {
    render(
      <StrictMode>
        <CardOpenedEvent cardId={ID} isOwner={false} signedIn={false} />
      </StrictMode>
    );

    expect(trackEvent).toHaveBeenCalledTimes(1);
  });

  it('says when the owner opened their own card', () => {
    render(<CardOpenedEvent cardId={ID} isOwner signedIn />);

    expect(trackEvent).toHaveBeenCalledWith('card_link_opened', {
      card_id: ID,
      is_owner: true,
      signed_in: true,
    });
  });
});
