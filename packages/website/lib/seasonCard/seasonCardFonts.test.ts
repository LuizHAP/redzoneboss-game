import { describe, expect, it, vi } from 'vitest';

import { loadSeasonCardFonts } from './seasonCardFonts';

const readFile = vi.fn();
vi.mock('node:fs/promises', () => ({
  readFile: (path: string) => readFile(path),
}));

describe("the season card's fonts", () => {
  it('tries the files again after a failed load, then keeps them', async () => {
    readFile.mockRejectedValueOnce(new Error('EMFILE')).mockResolvedValue(Buffer.from('ttf'));

    await expect(loadSeasonCardFonts()).rejects.toThrow('EMFILE');
    const fonts = await loadSeasonCardFonts();
    const reads = readFile.mock.calls.length;
    await loadSeasonCardFonts();

    expect(fonts.map((font) => [font.name, font.weight])).toEqual([
      ['Oswald', 500],
      ['Oswald', 600],
      ['Oswald', 700],
      ['Barlow', 400],
      ['Barlow', 500],
      ['Barlow', 600],
      ['Barlow', 700],
    ]);
    expect(readFile.mock.calls.length).toBe(reads);
  });
});
