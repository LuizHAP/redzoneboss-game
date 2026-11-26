import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readHomeHighlights } from './readHomeHighlights';

let connectionDone = true;
let finishConnection: () => void = () => undefined;
const latest = vi.fn();

vi.mock('next/server', () => ({
  connection: () =>
    connectionDone
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          finishConnection = resolve;
        }),
}));
vi.mock('@game/server/data/releases/getLatestReleases', () => ({
  getLatestHighlights: () => latest(),
}));

const release = (version: string, headline: string) => ({
  version,
  deployedAt: '2026-11-25T14:03:00Z',
  highlights: [{ headline, sentence: 'Frase.' }],
});

beforeEach(() => {
  connectionDone = true;
  latest.mockReset();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('readHomeHighlights', () => {
  it('gives the selection of what getLatestHighlights returns', async () => {
    latest.mockResolvedValue([release('1.5.0', 'A')]);

    await expect(readHomeHighlights()).resolves.toEqual([
      { headline: 'A', sentence: 'Frase.', version: '1.5.0', deployedAt: '2026-11-25T14:03:00Z' },
    ]);
  });

  it('reads only after the request is known', async () => {
    connectionDone = false;
    latest.mockResolvedValue([]);

    const read = readHomeHighlights();
    await Promise.resolve();
    expect(latest).not.toHaveBeenCalled();

    finishConnection();
    await read;

    expect(latest).toHaveBeenCalledOnce();
  });

  it('gives none and one [releases] warning when the read rejects', async () => {
    latest.mockRejectedValue(new Error('boom'));

    await expect(readHomeHighlights()).resolves.toEqual([]);
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(vi.mocked(console.warn).mock.calls[0]![0]).toMatch(/^\[releases\] /);
  });
});
