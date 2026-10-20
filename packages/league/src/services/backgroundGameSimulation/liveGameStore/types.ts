import type { z } from 'zod';

import type { situationSchema } from './situationSchema';

export type Situation = z.infer<typeof situationSchema>;

export interface LiveGameRecord {
  snap: number;
  situation: Situation;
  answer: unknown;
}
