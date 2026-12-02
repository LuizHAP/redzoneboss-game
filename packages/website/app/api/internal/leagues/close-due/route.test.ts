import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GET, maxDuration, POST } from './route';

const handleCloseDue = vi.fn();
vi.mock('@game/server/league/handleCloseDue', () => ({
  handleCloseDue: (request: Request) => handleCloseDue(request),
}));

beforeEach(() => {
  handleCloseDue.mockReset();
});

describe('the close-due route', () => {
  it('hands a POST to the handler', async () => {
    handleCloseDue.mockResolvedValue(Response.json({ closed: 1, pending: 0 }));
    const request = new Request('http://localhost/api/internal/leagues/close-due', {
      method: 'POST',
    });

    const response = await POST(request);

    expect(handleCloseDue).toHaveBeenCalledWith(request);
    expect(await response.json()).toEqual({ closed: 1, pending: 0 });
  });

  it('answers 405 to a GET and runs nothing', async () => {
    const response = await GET();

    expect(response.status).toBe(405);
    expect(handleCloseDue).not.toHaveBeenCalled();
  });

  it('allows a minute of work', () => {
    expect(maxDuration).toBe(60);
  });
});
