import 'server-only';

import { refresh } from 'next/cache';
import type { z } from 'zod';

import { AdminRefusal } from './adminRefusal';
import type { AdminActionResult } from './types';

import type { VerifiedAdmin } from '@admin/server/session/types';
import { verifyAdmin } from '@admin/server/session/verifyAdmin';

// The admin check comes before reading the input, so a stranger learns nothing from the answer.
export function adminAction<Schema extends z.ZodType, Data>(
  schema: Schema,
  change: (admin: VerifiedAdmin, input: z.output<Schema>) => Promise<Data>
): (input: z.input<Schema>) => Promise<AdminActionResult<Data>> {
  return async (input) => {
    const admin = await verifyAdmin();
    if (admin === null) {
      return { ok: false, error: 'not_found' };
    }
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message;
      return { ok: false, error: 'invalid_input', ...(message === undefined ? {} : { message }) };
    }
    try {
      const data = await change(admin, parsed.data);
      refresh();
      return { ok: true, data };
    } catch (error) {
      if (error instanceof AdminRefusal) {
        return { ok: false, error: error.error, message: error.message };
      }
      console.error('[adminAction] The change failed:', error);
      return { ok: false, error: 'failed' };
    }
  };
}
