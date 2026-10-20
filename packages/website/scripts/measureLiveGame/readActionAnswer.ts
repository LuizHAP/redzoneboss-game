import type { ActionAnswer } from './types';

// A Server Action answers in React's flight format: one `id:json` row per line, the root row
// holding the action's value under `a`, inline or as a `$@id` reference to another row.
export function readActionAnswer(body: string): ActionAnswer {
  const rows = new Map<string, unknown>();
  for (const line of body.split('\n')) {
    const colon = line.indexOf(':');
    if (colon <= 0) continue;
    const json = line.slice(colon + 1);
    if (!json.startsWith('{') && !json.startsWith('[')) continue;
    rows.set(line.slice(0, colon), JSON.parse(json));
  }
  const root = rows.get('0') as { a?: unknown } | undefined;
  const value =
    typeof root?.a === 'string' && root.a.startsWith('$@') ? rows.get(root.a.slice(2)) : root?.a;
  if (typeof value !== 'object' || value === null || !('ok' in value)) {
    throw new Error(`Not an action's answer: ${body.slice(0, 300)}`);
  }
  return value as ActionAnswer;
}
