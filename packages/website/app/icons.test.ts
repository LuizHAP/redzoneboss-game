import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

function pngSize(png: Buffer): [number, number] {
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

function appFile(name: string): Buffer {
  return fs.readFileSync(path.resolve(__dirname, name));
}

describe('the site icons', () => {
  it('serves the tab icon at 16, 32 and 48 px, each drawn for its size', () => {
    const ico = appFile('favicon.ico');
    const count = ico.readUInt16LE(4);
    const images = Array.from({ length: count }, (_, index) => {
      const entry = 6 + index * 16;
      const png = ico
        .subarray(ico.readUInt32LE(entry + 12))
        .subarray(0, ico.readUInt32LE(entry + 8));
      return { declared: ico.readUInt8(entry), png };
    });

    expect(images.map((image) => image.declared)).toEqual([16, 32, 48]);
    for (const { declared, png } of images) {
      expect(png.subarray(0, 4).equals(PNG_SIGNATURE)).toBe(true);
      expect(pngSize(png)).toEqual([declared, declared]);
    }
  });

  it('serves the large icon at 512 px and the Apple icon at 180 px', () => {
    expect(pngSize(appFile('icon.png'))).toEqual([512, 512]);
    expect(pngSize(appFile('apple-icon.png'))).toEqual([180, 180]);
  });
});
