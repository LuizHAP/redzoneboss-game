import { DEMO_MAX_SNAPS } from '@endzone/league/services/demoGame/demoGameLimits';
import { demoSituationSchema } from '@endzone/league/services/demoGame/demoSituationSchema';
import { z } from 'zod';

const DEMO_GAME_ID = /^demo-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const gameId = z.string().regex(DEMO_GAME_ID);
const snap = z.number().int().min(0).max(DEMO_MAX_SNAPS).optional();

export const demoKickoffInput = z.object({
  gameId,
  situation: demoSituationSchema,
  receivingTeam: z.enum(['home', 'away']),
  snap,
});

export const demoSnapInput = z.object({
  gameId,
  situation: demoSituationSchema,
  playType: z.enum(['auto', 'punt', 'field_goal']),
  tacticalDecision: z.enum(['punt', 'field_goal', 'go_for_it']).optional(),
  snap,
});

export const demoFinishInput = z.object({ gameId, situation: demoSituationSchema, snap });
