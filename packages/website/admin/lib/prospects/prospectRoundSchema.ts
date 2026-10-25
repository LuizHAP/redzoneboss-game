import { z } from 'zod';

import { PROSPECT_BANDS, PROSPECT_KINDS } from './prospectValues';

const optionalText = z
  .string()
  .trim()
  .nullish()
  .transform((value) => (value === '' || value === undefined ? null : value));
const isoDate = z.iso.date();

// X allows letters, digits and underscores, up to 15; stored lowercased without the @.
export const handleSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/^@/, '').toLowerCase())
  .pipe(z.string().regex(/^[a-z0-9_]{1,15}$/, 'Handle fora da regra do X'));

export const refSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9-]{2,40}$/, 'Link fora da regra (a-z, 0-9 e hífen)');

export const prospectSchema = z.object({
  handle: handleSchema,
  name: z.string().trim().min(1, 'Sem nome'),
  kind: z.enum(PROSPECT_KINDS, 'Tipo desconhecido'),
  followers: z
    .number()
    .int()
    .nonnegative()
    .nullish()
    .transform((value) => value ?? null),
  followersVerified: z.boolean().default(false),
  engagement: optionalText,
  lastPost: isoDate.nullish().transform((value) => value ?? null),
  why: optionalText,
  score: z.number().int().min(1).max(5),
  band: z.enum(PROSPECT_BANDS, 'Faixa desconhecida'),
  ref: z
    .union([refSchema, z.literal(''), z.null()])
    .optional()
    .transform((value) => (value === '' || value === undefined ? null : value)),
  review: z.boolean().default(false),
  notes: optionalText,
  dm: optionalText,
  followUp: optionalText,
});

export const roundSchema = z.object({
  round: isoDate.nullish().transform((value) => value ?? null),
  prospects: z.array(z.unknown()),
});
