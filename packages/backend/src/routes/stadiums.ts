import { Router } from 'express';

import {
  getAllStadiums,
  getStadiumById,
} from '@/controllers/franchiseController/franchiseController';
import { asyncHandler } from '@/middleware/asyncHandler';

export const stadiumsRouter = Router();

/**
 * @route   GET /api/stadiums
 * @desc    Get all NFL stadiums
 * @access  Public
 */
stadiumsRouter.get('/', asyncHandler(getAllStadiums));

/**
 * @route   GET /api/stadiums/:id
 * @desc    Get a single stadium by ID with team information
 * @access  Public
 */
stadiumsRouter.get('/:id', asyncHandler(getStadiumById));

export default stadiumsRouter;
