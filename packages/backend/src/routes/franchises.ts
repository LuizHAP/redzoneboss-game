import { Router } from 'express';
import { FranchiseController } from '../controllers/franchiseController';

export const franchisesRouter = Router();

/**
 * @route   GET /api/franchises
 * @desc    Get all NFL franchises (teams)
 * @access  Public
 */
franchisesRouter.get('/', FranchiseController.getAllFranchises);

/**
 * @route   GET /api/franchises/:id
 * @desc    Get a single franchise by ID with stadium details
 * @access  Public
 */
franchisesRouter.get('/:id', FranchiseController.getFranchiseById);

/**
 * @route   GET /api/franchises/:id/stadium
 * @desc    Get stadium information for a franchise
 * @access  Public
 */
franchisesRouter.get('/:id/stadium', FranchiseController.getFranchiseStadium);

/**
 * @route   GET /api/franchises/:id/roster
 * @desc    Get player roster for a franchise
 * @access  Public
 */
franchisesRouter.get('/:id/roster', FranchiseController.getFranchiseRoster);

export default franchisesRouter;
