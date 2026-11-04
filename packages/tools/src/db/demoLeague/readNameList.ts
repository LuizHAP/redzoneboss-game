import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'data');
const SECTION_PREFIX = '## ';

export function readNameList(
  fileName: string,
  section?: string,
  directory: string = DATA_DIR
): string[] {
  const names: string[] = [];
  let current: string | undefined;
  for (const line of fs.readFileSync(path.join(directory, fileName), 'utf8').split('\n')) {
    const text = line.trim();
    if (text.startsWith(SECTION_PREFIX)) {
      current = text.slice(SECTION_PREFIX.length).trim();
    } else if (text !== '' && !text.startsWith('#') && current === section) {
      names.push(text);
    }
  }
  return names;
}
