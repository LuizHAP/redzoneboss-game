import { gzipSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { parseCsv, readCsvGz } from './readCsvGz';

describe('parseCsv', () => {
  it('reads each line after the header as a record', () => {
    expect(parseCsv('team,full_name\nKC,Patrick Mahomes\nBUF,Josh Allen\n')).toEqual([
      { team: 'KC', full_name: 'Patrick Mahomes' },
      { team: 'BUF', full_name: 'Josh Allen' },
    ]);
  });

  it('keeps commas, newlines and doubled quotes inside quoted fields', () => {
    expect(parseCsv('college,note\n"California, Berkeley","line one\nline ""two"""\n')).toEqual([
      { college: 'California, Berkeley', note: 'line one\nline "two"' },
    ]);
  });

  it('keeps empty fields as empty strings and accepts CRLF line ends', () => {
    expect(parseCsv('a,b,c\r\n1,,3\r\n')).toEqual([{ a: '1', b: '', c: '3' }]);
  });

  it('reads a file without a final newline', () => {
    expect(parseCsv('a\n1')).toEqual([{ a: '1' }]);
  });
});

describe('readCsvGz', () => {
  it('unzips a gzip buffer before reading it', () => {
    expect(readCsvGz(gzipSync('week,status\n5,ACT\n'))).toEqual([{ week: '5', status: 'ACT' }]);
  });
});
