import { Router } from 'express';

import {
  getAllStadiums,
  getStadiumById,
} from '@/controllers/franchiseController/franchiseController';

export const stadiumsRouter = Router();

/**
 * @route   GET /api/stadiums
 * @desc    Get all NFL stadiums
 * @access  Public
 */
stadiumsRouter.get('/', getAllStadiums);

/**
 * @route   GET /api/stadiums/:id
 * @desc    Get a single stadium by ID with team information
 * @access  Public
 */
stadiumsRouter.get('/:id', getStadiumById);

export default stadiumsRouter;
