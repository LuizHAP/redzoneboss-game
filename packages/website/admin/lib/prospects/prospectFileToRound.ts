import { parseCsv } from './csvRows';
import { parseMarkdownTable } from './markdownTable';
import { channelOf, COLUMNS, columnKey, kindOf, languageOf } from './prospectFileColumns';

type Row = Record<string, string>;

const EMPTY = new Set(['', '-', '—', '–']);
const NOT_FOUND_YET = /^\[localizar\]$/i;

function tableOf(text: string): { headers: string[]; rows: string[][] } | null {
  const markdown = parseMarkdownTable(text);
  if (markdown !== null) return markdown;
  const [headers, ...rows] = parseCsv(text);
  return headers !== undefined && headers.length > 1 ? { headers, rows } : null;
}

function rowsOf(table: { headers: string[]; rows: string[][] }): Row[] | null {
  const fields = table.headers.map((header) => COLUMNS[columnKey(header)]);
  if (!fields.includes('name') || !fields.includes('channel')) return null;
  return table.rows.map((cells) => {
    const row: Row = {};
    fields.forEach((field, index) => {
      if (field !== undefined) row[field] = cells[index]?.trim() ?? '';
    });
    return row;
  });
}

const unquote = (value: string) => value.replace(/^["“”]+|["“”]+$/g, '').trim();

/** The draft of a row. "igual ao 7" is the draft of row 7; a note on how to write it is no draft. */
function draftOf(row: Row, rows: Row[], depth = 0): string | null {
  const text = unquote(row.dm ?? '');
  if (EMPTY.has(text)) return null;
  const same = text.match(/^igual ao (\d+)$/i);
  if (same !== null) {
    const other = rows.find((candidate) => candidate.number === same[1]);
    return other === undefined || depth > 5 ? null : draftOf(other, rows, depth + 1);
  }
  return /^redigir\b/i.test(text) ? null : text;
}

function itemOf(row: Row, rows: Row[]): Record<string, unknown> {
  const text = (value: string | undefined) =>
    EMPTY.has(value ?? '') || NOT_FOUND_YET.test(value ?? '') ? null : value;
  return {
    channel: channelOf(row.channel ?? ''),
    name: row.name,
    kind: kindOf(row.kind ?? ''),
    url: text(row.url),
    language: languageOf(row.language ?? '') || null,
    score: Number.parseInt(row.score ?? '', 10),
    why: text(row.why),
    notes: text(row.notes),
    dm: draftOf(row, rows),
    sourceUrl: text(row.sourceUrl),
  };
}

/**
 * A Markdown table or a CSV with the pipeline's columns (in Portuguese or English), as the round
 * the review reads; null when the text is neither. A link of "[localizar]" is no link yet.
 */
export function prospectFileToRound(text: string): { prospects: unknown[] } | null {
  if (text.trimStart().startsWith('{')) return null;
  const table = tableOf(text);
  const rows = table === null ? null : rowsOf(table);
  return rows === null ? null : { prospects: rows.map((row) => itemOf(row, rows)) };
}
