import type { ProspectChannel } from './types';

const MAX = 40;

function tidy(text: string, max: number): string {
  return text.slice(0, max).replace(/-+$/, '');
}

function baseFrom(handle: string, channel: ProspectChannel): string {
  const base = tidy(handle.replaceAll('_', '-'), MAX);
  if (base.length >= 2) return base;
  return tidy(base === '' ? channel : `${channel}-${base}`, MAX);
}

export function prospectRefFromHandle(
  handle: string,
  channel: ProspectChannel,
  taken: ReadonlySet<string>
): string {
  const base = baseFrom(handle, channel);
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) {
    const suffix = `-${n}`;
    const candidate = `${tidy(base, MAX - suffix.length)}${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
}
