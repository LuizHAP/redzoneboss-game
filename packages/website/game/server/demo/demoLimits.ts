import 'server-only';

export const DEMO_STARTS_PER_ADDRESS = 10;
// Ten starts of a quarter's 99th percentile (42 snaps), with a fifth over, to the nearest 50.
export const DEMO_SNAPS_PER_ADDRESS = 500;

const WINDOW_MS = 60 * 60 * 1000;

interface Count {
  count: number;
  resetTime: number;
}

// Per server instance and lost on a restart: a brake on cost, not a guarantee.
const starts = new Map<string, Count>();
const snaps = new Map<string, Count>();

const factor = () => (process.env.NODE_ENV === 'development' ? 10 : 1);

function live(counts: Map<string, Count>, address: string): Count | undefined {
  const entry = counts.get(address);
  return entry !== undefined && entry.resetTime > Date.now() ? entry : undefined;
}

function dropExpired(): void {
  for (const counts of [starts, snaps]) {
    for (const [address, entry] of counts) {
      if (entry.resetTime <= Date.now()) counts.delete(address);
    }
  }
}

/** Counts a start, or answers false when the address has made its starts for the hour. */
export function takeStart(address: string): boolean {
  dropExpired();
  const entry = live(starts, address) ?? { count: 0, resetTime: Date.now() + WINDOW_MS };
  if (entry.count >= DEMO_STARTS_PER_ADDRESS * factor()) return false;
  starts.set(address, { ...entry, count: entry.count + 1 });
  return true;
}

export function takeSnaps(address: string, played: number): void {
  const entry = live(snaps, address) ?? { count: 0, resetTime: Date.now() + WINDOW_MS };
  snaps.set(address, { ...entry, count: entry.count + played });
}

export function snapsLeft(address: string): number {
  const used = live(snaps, address)?.count ?? 0;
  return Math.max(0, DEMO_SNAPS_PER_ADDRESS * factor() - used);
}

export function forgetDemoLimits(): void {
  starts.clear();
  snaps.clear();
}

export function trackedAddresses(): number {
  return new Set([...starts.keys(), ...snaps.keys()]).size;
}
