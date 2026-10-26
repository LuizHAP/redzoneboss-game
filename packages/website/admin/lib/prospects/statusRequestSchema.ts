import { z } from 'zod';

import { handleSchema } from './prospectRoundSchema';
import { PROSPECT_STATUSES } from './prospectValues';

export const MAX_STATUS_NOTE = 500;

/** The bot's request to set one prospect's status. */
export const statusRequestSchema = z.object({
  handle: handleSchema,
  status: z.enum(PROSPECT_STATUSES),
  note: z
    .string()
    .trim()
    .max(MAX_STATUS_NOTE)
    .nullish()
    .transform((value) => (value === '' || value === undefined ? null : value)),
});

export type StatusRequestField = 'handle' | 'status' | 'note' | 'body';

/** The request, or the first field that breaks its rule. */
export function readStatusRequest(
  input: unknown
):
  | { ok: true; request: z.output<typeof statusRequestSchema> }
  | { ok: false; field: StatusRequestField } {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { ok: false, field: 'body' };
  }
  const parsed = statusRequestSchema.safeParse(input);
  if (parsed.success) return { ok: true, request: parsed.data };
  const field = parsed.error.issues[0]?.path[0];
  return { ok: false, field: field === 'status' || field === 'note' ? field : 'handle' };
}
