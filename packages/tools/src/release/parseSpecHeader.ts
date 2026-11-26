import { readHeaderLines } from './readHeaderLines';

const TITLE_PREFIX = '# Feature Specification: ';
const OPT_OUT = /^\*\*Player notes\*\*:\s*none\s*$/i;

export function parseSpecHeader(text: string): { title: string | undefined; optedOut: boolean } {
  const [first = ''] = text.split(/\r?\n/);
  const title = first.startsWith(TITLE_PREFIX) ? first.slice(TITLE_PREFIX.length).trim() : '';
  const optedOut = readHeaderLines(text).some((line) => OPT_OUT.test(line));
  return { title: title === '' ? undefined : title, optedOut };
}
