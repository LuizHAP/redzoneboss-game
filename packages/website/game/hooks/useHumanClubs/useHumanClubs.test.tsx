import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useHumanClubs } from './useHumanClubs';

import type { CareerContextValue } from '@game/lib/career/types';

let career: CareerContextValue | undefined;
vi.mock('@game/lib/career/careerProvider', () => ({ useOptionalCareer: () => career }));

const seat = (username: string, teamId: string, you = false) => ({
  username,
  teamId,
  you,
  ready: false,
  outOfPlayoffs: false,
});

beforeEach(() => {
  career = undefined;
});

describe('useHumanClubs', () => {
  it('is empty outside a career page and for a solo career', () => {
    expect(renderHook(() => useHumanClubs()).result.current).toEqual({});

    career = { snapshot: { league: null } as never, status: 'ready', error: null, reload: vi.fn() };
    expect(renderHook(() => useHumanClubs()).result.current).toEqual({});
  });

  it("maps the other humans' clubs to their usernames", () => {
    career = {
      snapshot: {
        league: { seats: [seat('ana', 'team-gb', true), seat('bia', 'team-kc')] },
      } as never,
      status: 'ready',
      error: null,
      reload: vi.fn(),
    };

    expect(renderHook(() => useHumanClubs()).result.current).toEqual({ 'team-kc': 'bia' });
  });
});
