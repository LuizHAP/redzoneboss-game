import { z } from 'zod';

import { normalizeProspectUrl, prospectSlug } from './prospectIdentity';
import {
  PROSPECT_BANDS,
  PROSPECT_CHANNELS,
  PROSPECT_KINDS,
  PROSPECT_LANGUAGES,
} from './prospectValues';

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

const xProspectFields = z.object({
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

/** What an account on X is not: no link, no language, the X channel. */
const NOT_ELSEWHERE = { url: null, urlKey: null, language: null, sourceUrl: null } as const;

export const prospectSchema = xProspectFields.transform((prospect) => ({
  ...prospect,
  channel: 'x' as const,
  ...NOT_ELSEWHERE,
}));

const OTHER_CHANNELS = PROSPECT_CHANNELS.filter((channel) => channel !== 'x');

/** A prospect found off X: the link, when there is one, is its identity; the handle is a slug. */
export const otherProspectSchema = z
  .object({
    channel: z.enum(OTHER_CHANNELS as [string, ...string[]], 'Canal desconhecido'),
    name: z.string().trim().min(1, 'Sem nome'),
    kind: z.enum(PROSPECT_KINDS, 'Tipo desconhecido'),
    url: z
      .string()
      .trim()
      .nullish()
      .transform((value) => (value === undefined || value === '' || value === null ? null : value))
      .refine((value) => value === null || normalizeProspectUrl(value) !== null, 'Link inválido'),
    language: z.enum(PROSPECT_LANGUAGES, 'Idioma desconhecido').nullish(),
    sourceUrl: optionalText,
    why: optionalText,
    score: z.number().int().min(1).max(5),
    band: z.enum(PROSPECT_BANDS, 'Faixa desconhecida').default('unknown'),
    notes: optionalText,
    dm: optionalText,
    review: z.boolean().default(false),
  })
  .transform(({ channel, url, language, ...rest }) => ({
    ...rest,
    channel: channel as Exclude<(typeof PROSPECT_CHANNELS)[number], 'x'>,
    url,
    urlKey: url === null ? null : normalizeProspectUrl(url),
    language: language ?? null,
    handle: prospectSlug(channel, rest.name),
    followers: null,
    followersVerified: false,
    engagement: null,
    lastPost: null,
    ref: null,
    followUp: null,
  }));

export const roundSchema = z.object({
  round: isoDate.nullish().transform((value) => value ?? null),
  prospects: z.array(z.unknown()),
});
