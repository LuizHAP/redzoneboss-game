import type { ReleaseRequest } from './types';

const USAGE = [
  'Usage: yarn release --commit <sha> [--url <deploy address>]',
  '  Records the release of a published commit: a tag and a GitHub Release. Safe to run again.',
].join('\n');

type Parsed = ({ kind: 'ok' } & ReleaseRequest) | { kind: 'usage'; text: string };

export function parseReleaseArguments(argv: string[]): Parsed {
  const values = new Map<string, string>();
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const value = argv[i + 1];
    if ((flag !== '--commit' && flag !== '--url') || value === undefined || values.has(flag)) {
      return { kind: 'usage', text: USAGE };
    }
    if (value.startsWith('--') && value !== '') return { kind: 'usage', text: USAGE };
    values.set(flag, value);
  }
  const commit = values.get('--commit');
  if (commit === undefined || commit === '') return { kind: 'usage', text: USAGE };
  const url = values.get('--url');
  return {
    kind: 'ok',
    commit,
    address: url !== undefined && /^https?:\/\//.test(url) ? url : undefined,
  };
}
