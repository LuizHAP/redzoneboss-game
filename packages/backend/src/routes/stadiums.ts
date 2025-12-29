import { Router } from 'express';
import { FranchiseController } from '../controllers/franchiseController';

export const stadiumsRouter = Router();

/**
 * @route   GET /api/stadiums
 * @desc    Get all NFL stadiums
 * @access  Public
 */
stadiumsRouter.get('/', FranchiseController.getAllStadiums);

/**
 * @route   GET /api/stadiums/:id
 * @desc    Get a single stadium by ID with team information
 * @access  Public
 */
stadiumsRouter.get('/:id', FranchiseController.getStadiumById);

export default stadiumsRouter;
