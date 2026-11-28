import { describe, expect, it } from 'vitest';

import { kickoff, playSnap, readLiveState } from '../gameActions';
import { snapCheckingServer } from './snapCheckingServer';

const play = (snap: number) => playSnap({ gameId: 'user-game', playType: 'auto', snap });

describe('snapCheckingServer', () => {
  it('plays the current number and moves the game on', async () => {
    const server = snapCheckingServer();

    const kicked = await kickoff({ gameId: 'user-game', receivingTeam: 'home', snap: 0 });
    const played = await play(1);

    expect(kicked).toMatchObject({ ok: true, data: { nextSnap: 1 } });
    expect(played).toMatchObject({ ok: true, data: { nextSnap: 2 } });
    expect(server.current).toBe(2);
    expect(server.refusals).toEqual([]);
  });

  it('answers the previous number again with the same answer', async () => {
    const server = snapCheckingServer({ start: 4 });

    const first = await play(4);
    const again = await play(4);

    expect(again).toBe(first);
    expect(server.current).toBe(5);
  });

  it.each([2, 7])('refuses number %i with the current one', async (snap) => {
    const server = snapCheckingServer({ start: 4 });
    await play(4);

    const refused = await play(snap);

    expect(refused).toEqual({
      ok: false,
      error: 'stale_snap',
      message: 'The game moved on',
      currentSnap: 5,
    });
    expect(server.refusals).toEqual([snap]);
    expect(server.current).toBe(5);
  });

  it('keeps a held answer until release', async () => {
    const server = snapCheckingServer();
    server.hold();
    let answered = false;

    const pending = play(0).then(() => {
      answered = true;
    });
    await Promise.resolve();
    expect(answered).toBe(false);
    expect(server.heldAnswers()).toBe(1);

    server.release();
    await pending;
    expect(answered).toBe(true);
  });

  it("makes the browser's next number stale when another window moves the game on", async () => {
    const server = snapCheckingServer();
    await play(0);

    server.moveOn(2);

    expect(await play(1)).toMatchObject({ ok: false, error: 'stale_snap', currentSnap: 3 });
  });

  it('fails a read as often as asked, then answers with the current number', async () => {
    const server = snapCheckingServer();
    await play(0);
    server.readFails(1);

    await expect(readLiveState({ gameId: 'user-game' })).rejects.toThrow('Failed to fetch');
    expect(await readLiveState({ gameId: 'user-game' })).toMatchObject({
      ok: true,
      data: { nextSnap: 1, plays: [{ description: 'Runs for 4 yards', teamId: 'away-1' }] },
    });
  });

  it('keeps a held read until release and counts every read', async () => {
    const server = snapCheckingServer();
    server.hold();
    let answered = false;

    const pending = readLiveState({ gameId: 'user-game' }).then(() => {
      answered = true;
    });
    await Promise.resolve();
    expect(answered).toBe(false);

    server.release();
    await pending;
    expect(answered).toBe(true);
    expect(server.reads).toBe(1);
  });

  it('answers held reads one at a time, each with the game as it was when asked', async () => {
    const server = snapCheckingServer();
    server.holdReads();
    const first = readLiveState({ gameId: 'user-game' });
    await play(0);
    const second = readLiveState({ gameId: 'user-game' });

    server.releaseRead();
    expect(await first).toMatchObject({ data: { nextSnap: 0 } });
    server.releaseRead();
    expect(await second).toMatchObject({ data: { nextSnap: 1 } });
    expect(server.heldAnswers()).toBe(0);
  });

  it('fails a scripted snap once, then plays it on the retry', async () => {
    const server = snapCheckingServer({ script: { 0: 'failure' } });

    expect(await play(0)).toMatchObject({ ok: false, error: 'failed' });
    expect(await play(0)).toMatchObject({ ok: true, data: { nextSnap: 1 } });
    expect(server.playSnaps()).toEqual([0, 0]);
    expect(server.refusals).toEqual([]);
  });
});
