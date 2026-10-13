import { gunzipSync } from 'node:zlib';

import type { CsvRow } from './types';

function splitFields(text: string): string[][] {
  const lines: string[][] = [];
  let fields: string[] = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      fields.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      fields.push(field);
      lines.push(fields);
      fields = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field !== '' || fields.length > 0) {
    fields.push(field);
    lines.push(fields);
  }
  return lines;
}

export function parseCsv(text: string): CsvRow[] {
  const [header, ...lines] = splitFields(text);
  if (header === undefined) return [];
  return lines.map((values) =>
    Object.fromEntries(header.map((name, index) => [name, values[index] ?? '']))
  );
}

export function readCsvGz(buffer: Buffer): CsvRow[] {
  return parseCsv(gunzipSync(buffer).toString('utf8'));
}
