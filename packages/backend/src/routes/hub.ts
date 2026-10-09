import { Router } from 'express';

import { getHub } from '@/controllers/hubController/hubController';
import { asyncHandler } from '@/middleware/asyncHandler';

export const hubRouter = Router();

/**
 * @route   GET /api/hub/:teamId
 * @desc    The HQ snapshot of a team
 * @access  Public
 */
hubRouter.get('/:teamId', asyncHandler(getHub));
