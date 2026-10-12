import fs from 'node:fs';
import path from 'node:path';

import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { PreviewSection } from './previewSection';

function webpSize(file: Buffer): { width: number; height: number } {
  expect(file.subarray(0, 4).toString()).toBe('RIFF');
  expect(file.subarray(12, 16).toString()).toBe('VP8 ');
  return { width: file.readUInt16LE(26) & 0x3fff, height: file.readUInt16LE(28) & 0x3fff };
}

describe('PreviewSection', () => {
  // Next's image cache (local and on Vercel) is keyed by the URL, so a replaced preview keeps
  // showing the old picture for hours unless the file gets a new name.
  it('shows a preview file that exists, at the size of its frame', () => {
    const html = renderToString(<PreviewSection />);
    const source = decodeURIComponent(/url=([^&"]+)/.exec(html)?.[1] ?? '');
    const file = fs.readFileSync(path.join(__dirname, '../../public', source));

    expect(source).toBe('/hqPreview.webp');
    expect(webpSize(file)).toEqual({ width: 1440, height: 1180 });
  });
});
