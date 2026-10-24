import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { inflateSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

// An 8-bit RGBA PNG, unfiltered row by row (enough for the one image this test reads)
function decodeRgba(png: Buffer): {
  width: number;
  height: number;
  pixel: (x: number, y: number) => number[];
} {
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const chunks: Buffer[] = [];
  for (let at = 8; at < png.length; ) {
    const length = png.readUInt32BE(at);
    if (png.toString('ascii', at + 4, at + 8) === 'IDAT')
      chunks.push(png.subarray(at + 8, at + 8 + length));
    at += length + 12;
  }
  const raw = inflateSync(Buffer.concat(chunks));
  const stride = width * 4;
  const rows: Buffer[] = [];
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    const up = rows[y - 1];
    for (let i = 0; i < stride; i++) {
      const a = i >= 4 ? line[i - 4]! : 0;
      const b = up ? up[i]! : 0;
      const c = up && i >= 4 ? up[i - 4]! : 0;
      const paeth = () => {
        const p = a + b - c;
        const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
        return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      };
      const add = [0, a, b, Math.floor((a + b) / 2), paeth()][filter]!;
      line[i] = (line[i]! + add) & 0xff;
    }
    rows.push(line);
  }
  return { width, height, pixel: (x, y) => [...rows[y]!.subarray(x * 4, x * 4 + 4)] };
}

// In dark mode Gmail and Outlook on phones invert the email's dark background to light but not its
// images: a white wordmark on a transparent background disappeared (2026-10-23).
describe('the wordmark the account emails show', () => {
  it('carries its own dark background, at the size the templates name', async () => {
    const png = await readFile(path.resolve(__dirname, '../../public/brand/wordmark-email.png'));
    const { width, height, pixel } = decodeRgba(png);

    expect([width, height]).toEqual([720, 141]);
    expect(png[25]).toBe(6);
    const [red, green, blue, alpha] = pixel(30, 4);
    expect(alpha).toBe(255);
    expect(Math.max(red!, green!, blue!)).toBeLessThan(32);
  });
});
