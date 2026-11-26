import { describe, expect, it } from 'vitest';

import { readHeaderLines } from './readHeaderLines';

describe('readHeaderLines', () => {
  it('gives the lines after the first and before the first heading', () => {
    const text =
      '# Feature Specification: X\n\n**Status**: Draft\n**Input**: y\n\n## Summary\n\nz\n';

    expect(readHeaderLines(text)).toEqual(['', '**Status**: Draft', '**Input**: y', '']);
  });

  it('removes a single-line and a multi-line HTML comment', () => {
    const text = '# T\n<!-- **a**: 1 -->\n**b**: 2\n<!--\n**c**: 3\n-->\n**d**: 4\n## S\n';

    expect(readHeaderLines(text).filter((line) => line.startsWith('**'))).toEqual([
      '**b**: 2',
      '**d**: 4',
    ]);
  });

  it('gives every line after the first when there is no heading', () => {
    expect(readHeaderLines('# T\n**a**: 1\n**b**: 2')).toEqual(['**a**: 1', '**b**: 2']);
  });

  it('gives none for an empty text', () => {
    expect(readHeaderLines('')).toEqual([]);
  });
});
