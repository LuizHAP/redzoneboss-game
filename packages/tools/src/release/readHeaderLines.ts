export function readHeaderLines(text: string): string[] {
  const [, ...rest] = text.split(/\r?\n/);
  const firstHeading = rest.findIndex((line) => line.startsWith('## '));
  const header = (firstHeading === -1 ? rest : rest.slice(0, firstHeading)).join('\n');
  const stripped = header.replace(/<!--[\s\S]*?-->/g, '');
  return stripped === '' ? [] : stripped.split('\n');
}
