const TITLE_PREFIX = '# Feature Specification: ';
const OPT_OUT = /^\*\*Player notes\*\*:\s*none\s*$/i;

export function parseSpecHeader(text: string): { title: string | undefined; optedOut: boolean } {
  const [first = '', ...rest] = text.split(/\r?\n/);
  const title = first.startsWith(TITLE_PREFIX) ? first.slice(TITLE_PREFIX.length).trim() : '';
  const firstHeading = rest.findIndex((line) => line.startsWith('## '));
  const header = (firstHeading === -1 ? rest : rest.slice(0, firstHeading)).join('\n');
  const optedOut = header
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')
    .some((line) => OPT_OUT.test(line));
  return { title: title === '' ? undefined : title, optedOut };
}
