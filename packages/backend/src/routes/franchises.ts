import { Router } from 'express';

import {
  getAllFranchises,
  getFranchiseById,
  getFranchiseStadium,
  getFranchiseRoster,
} from '@/controllers/franchiseController/franchiseController';
import { asyncHandler } from '@/middleware/asyncHandler';

export const franchisesRouter = Router();

/**
 * @route   GET /api/franchises
 * @desc    Get all NFL franchises (teams)
 * @access  Public
 */
franchisesRouter.get('/', asyncHandler(getAllFranchises));

/**
 * @route   GET /api/franchises/:id
 * @desc    Get a single franchise by ID with stadium details
 * @access  Public
 */
franchisesRouter.get('/:id', asyncHandler(getFranchiseById));

/**
 * @route   GET /api/franchises/:id/stadium
 * @desc    Get stadium information for a franchise
 * @access  Public
 */
franchisesRouter.get('/:id/stadium', asyncHandler(getFranchiseStadium));

/**
 * @route   GET /api/franchises/:id/roster
 * @desc    Get player roster for a franchise
 * @access  Public
 */
franchisesRouter.get('/:id/roster', asyncHandler(getFranchiseRoster));

export default franchisesRouter;
