import { API_BASE_URL } from '@endzone/shared/constants/app';
import { http, HttpResponse } from 'msw';
import { describe, it, expect } from 'vitest';

import { fetchHubSnapshot } from './hubApi';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { server } from '@game/__tests__/mocks/server';

describe('fetchHubSnapshot', () => {
  it("returns the envelope's data", async () => {
    const snapshot = makeHubSnapshot();
    server.use(
      http.get(`${API_BASE_URL}/hub/team-gb`, () =>
        HttpResponse.json({ success: true, data: snapshot })
      )
    );

    await expect(fetchHubSnapshot('team-gb')).resolves.toEqual(snapshot);
  });

  it("throws the server's message on a 404", async () => {
    server.use(
      http.get(`${API_BASE_URL}/hub/team-nope`, () =>
        HttpResponse.json(
          { success: false, error: { message: 'Team not found', statusCode: 404 } },
          { status: 404 }
        )
      )
    );

    await expect(fetchHubSnapshot('team-nope')).rejects.toThrow('Team not found');
  });

  it('throws when the envelope says it failed', async () => {
    server.use(
      http.get(`${API_BASE_URL}/hub/team-gb`, () =>
        HttpResponse.json({ success: false, error: { message: 'Boom', statusCode: 500 } })
      )
    );

    await expect(fetchHubSnapshot('team-gb')).rejects.toThrow('Boom');
  });

  it('throws on a network error', async () => {
    server.use(http.get(`${API_BASE_URL}/hub/team-gb`, () => HttpResponse.error()));

    await expect(fetchHubSnapshot('team-gb')).rejects.toThrow();
  });
});
