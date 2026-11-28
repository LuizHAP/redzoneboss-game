import { careers } from '@endzone/database/schema/careers';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';

import { FAST_FORWARD_LAPSE_MS, type FastForwardMark, type MarkProgress } from '../types';

export type TakeMarkResult =
  | { taken: true; replaced: FastForwardMark | null }
  | { taken: false; holder: FastForwardMark };

export function isMarkHeld(mark: FastForwardMark | null, now: Date): boolean {
  if (mark === null) return false;
  return now.getTime() - new Date(mark.touchedAt).getTime() < FAST_FORWARD_LAPSE_MS;
}

export async function readMark(db: Database, careerId: string): Promise<FastForwardMark | null> {
  const [row] = await db
    .select({ mark: careers.fastForward })
    .from(careers)
    .where(eq(careers.id, careerId));
  return (row?.mark as FastForwardMark | null | undefined) ?? null;
}

// The row lock makes two admins starting together take turns, so only one of them holds it.
export async function takeMark(
  db: Database,
  careerId: string,
  mark: FastForwardMark,
  now: Date
): Promise<TakeMarkResult> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ mark: careers.fastForward })
      .from(careers)
      .where(eq(careers.id, careerId))
      .for('update');
    const current = (row?.mark as FastForwardMark | null | undefined) ?? null;
    if (current !== null && isMarkHeld(current, now)) {
      return { taken: false, holder: current };
    }
    await tx.update(careers).set({ fastForward: mark }).where(eq(careers.id, careerId));
    return { taken: true, replaced: current };
  });
}

export async function touchMark(
  db: Database,
  careerId: string,
  adminUserId: string,
  now: Date,
  progress?: MarkProgress
): Promise<boolean> {
  const current = await readMark(db, careerId);
  if (current?.adminUserId !== adminUserId) return false;
  const touched: FastForwardMark = { ...current, touchedAt: now.toISOString() };
  if (progress !== undefined) {
    delete touched.steering;
    Object.assign(touched, progress);
  }
  await db.update(careers).set({ fastForward: touched }).where(eq(careers.id, careerId));
  return true;
}

export async function clearMark(
  db: Database,
  careerId: string,
  adminUserId: string
): Promise<FastForwardMark | null> {
  const current = await readMark(db, careerId);
  if (current?.adminUserId !== adminUserId) return null;
  await db.update(careers).set({ fastForward: null }).where(eq(careers.id, careerId));
  return current;
}
