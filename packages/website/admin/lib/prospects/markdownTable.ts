const SEPARATOR = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;

// A pipe escaped as "\|" stays in the cell.
function cellsOf(line: string): string[] {
  const cells = line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replaceAll('\\|', '|').trim());
  return cells;
}

/** The first Markdown table of a text (header, separator line, rows), or null when there is none. */
export function parseMarkdownTable(text: string): { headers: string[]; rows: string[][] } | null {
  const lines = text.split(/\r?\n/);
  const at = lines.findIndex(
    (line, index) =>
      index > 0 && line.includes('-') && SEPARATOR.test(line) && lines[index - 1]!.includes('|')
  );
  if (at < 1) return null;
  const rows: string[][] = [];
  for (const line of lines.slice(at + 1)) {
    if (!line.includes('|')) break;
    rows.push(cellsOf(line));
  }
  return { headers: cellsOf(lines[at - 1]!), rows };
}
