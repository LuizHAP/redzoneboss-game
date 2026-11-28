import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GET } from './route';

const answer = new Response('png');
const answerSeasonCardImage = vi.fn(async (_cardId: string, _format: string) => answer);
vi.mock('@game/server/seasonCard/answerSeasonCardImage', () => ({
  answerSeasonCardImage: (cardId: string, format: string) => answerSeasonCardImage(cardId, format),
}));

describe('the season card image route', () => {
  beforeEach(() => answerSeasonCardImage.mockClear());

  it("answers the card's image for the id and the format in the address", async () => {
    const response = await GET(new Request('http://localhost/card/x/image/story'), {
      params: Promise.resolve({ cardId: 'k3Vx9_aB-0zQwErTyUiq2L', format: 'story' }),
    });

    expect(answerSeasonCardImage).toHaveBeenCalledWith('k3Vx9_aB-0zQwErTyUiq2L', 'story');
    expect(response).toBe(answer);
  });

  it('sends an address with a query to the clean one, so the CDN keeps one copy per image', async () => {
    const response = await GET(
      new Request('http://localhost/card/k3Vx9_aB-0zQwErTyUiq2L/image/square?v=123'),
      { params: Promise.resolve({ cardId: 'k3Vx9_aB-0zQwErTyUiq2L', format: 'square' }) }
    );

    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe(
      'http://localhost/card/k3Vx9_aB-0zQwErTyUiq2L/image/square'
    );
    expect(answerSeasonCardImage).not.toHaveBeenCalled();
  });
});
