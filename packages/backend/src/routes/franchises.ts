import { Router } from 'express';
import {
  getAllFranchises,
  getFranchiseById,
  getFranchiseStadium,
  getFranchiseRoster,
} from '../controllers/franchiseController';

export const franchisesRouter = Router();

/**
 * @route   GET /api/franchises
 * @desc    Get all NFL franchises (teams)
 * @access  Public
 */
franchisesRouter.get('/', getAllFranchises);

/**
 * @route   GET /api/franchises/:id
 * @desc    Get a single franchise by ID with stadium details
 * @access  Public
 */
franchisesRouter.get('/:id', getFranchiseById);

/**
 * @route   GET /api/franchises/:id/stadium
 * @desc    Get stadium information for a franchise
 * @access  Public
 */
franchisesRouter.get('/:id/stadium', getFranchiseStadium);

/**
 * @route   GET /api/franchises/:id/roster
 * @desc    Get player roster for a franchise
 * @access  Public
 */
franchisesRouter.get('/:id/roster', getFranchiseRoster);

export default franchisesRouter;
