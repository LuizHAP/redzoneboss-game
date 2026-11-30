import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useIdeaVote } from './useIdeaVote';

const setIdeaVote = vi.fn();
vi.mock('@game/server/actions/ideas/setIdeaVote', () => ({
  setIdeaVote: (input: unknown) => setIdeaVote(input),
}));

const IDEA = { ideaId: '5c1a0000-0000-4000-8000-0000000000e1', voted: false, votes: 4 };

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(() => setIdeaVote.mockReset());

describe('voting from the board', () => {
  it('moves the vote and the count at once and asks for the state it wants', async () => {
    const answer = deferred<unknown>();
    setIdeaVote.mockReturnValue(answer.promise);
    const { result } = renderHook(() => useIdeaVote(IDEA));

    act(() => {
      void result.current.toggle();
    });

    expect(result.current).toMatchObject({ voted: true, votes: 5, pending: true });
    expect(setIdeaVote).toHaveBeenCalledWith({ ideaId: IDEA.ideaId, voted: true });

    await act(async () => {
      answer.resolve({ ok: true, data: { ideaId: IDEA.ideaId, voted: true, votes: 9 } });
    });

    expect(result.current).toMatchObject({ voted: true, votes: 9, pending: false, message: null });
  });

  it('takes the vote back with the opposite state', async () => {
    setIdeaVote.mockResolvedValue({
      ok: true,
      data: { ideaId: IDEA.ideaId, voted: false, votes: 3 },
    });
    const { result } = renderHook(() => useIdeaVote({ ...IDEA, voted: true }));

    await act(async () => result.current.toggle());

    expect(setIdeaVote).toHaveBeenCalledWith({ ideaId: IDEA.ideaId, voted: false });
    expect(result.current).toMatchObject({ voted: false, votes: 3 });
  });

  it('restores the earlier state and shows the refusal', async () => {
    setIdeaVote.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Esta ideia não está disponível para voto.',
      code: 'vote_unavailable',
    });
    const { result } = renderHook(() => useIdeaVote(IDEA));

    await act(async () => result.current.toggle());

    expect(result.current).toMatchObject({
      voted: false,
      votes: 4,
      message: 'Esta ideia não está disponível para voto.',
    });
  });

  it('shows the failure text when the answer carries no message', async () => {
    setIdeaVote.mockResolvedValue({ ok: false, error: 'failed' });
    const { result } = renderHook(() => useIdeaVote(IDEA));

    await act(async () => result.current.toggle());

    expect(result.current).toMatchObject({
      voted: false,
      message: 'Não foi possível registrar seu voto. Tente de novo.',
    });
  });

  it('ignores a second press while one is pending', async () => {
    const answer = deferred<unknown>();
    setIdeaVote.mockReturnValue(answer.promise);
    const { result } = renderHook(() => useIdeaVote(IDEA));

    act(() => {
      void result.current.toggle();
      void result.current.toggle();
    });

    expect(setIdeaVote).toHaveBeenCalledTimes(1);
    await act(async () => {
      answer.resolve({ ok: true, data: { ideaId: IDEA.ideaId, voted: true, votes: 5 } });
    });
  });
});
