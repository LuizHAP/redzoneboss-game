import { Router } from 'express';

import {
  getSettings,
  getFranchise,
  setFranchise,
  clearFranchise,
  migrateFromLocalStorage,
  getMigrationStatus,
} from '@/controllers/gameSettingsController/gameSettingsController';
import { asyncHandler } from '@/middleware/asyncHandler';

export const gameSettingsRouter = Router();

/**
 * @route   GET /api/game-settings
 * @desc    Get all game settings including selected franchise
 * @access  Public
 */
gameSettingsRouter.get('/', asyncHandler(getSettings));

/**
 * @route   GET /api/game-settings/franchise
 * @desc    Get the currently selected franchise
 * @access  Public
 */
gameSettingsRouter.get('/franchise', asyncHandler(getFranchise));

/**
 * @route   PUT /api/game-settings/franchise
 * @desc    Set the selected franchise
 * @access  Public
 * @body    { franchiseId: string, franchiseData?: SelectedFranchise }
 */
gameSettingsRouter.put('/franchise', asyncHandler(setFranchise));

/**
 * @route   DELETE /api/game-settings/franchise
 * @desc    Clear the selected franchise
 * @access  Public
 */
gameSettingsRouter.delete('/franchise', asyncHandler(clearFranchise));

/**
 * @route   POST /api/game-settings/migrate
 * @desc    Migrate franchise data from localStorage to database
 * @access  Public
 * @body    { franchiseData?: SelectedFranchise }
 */
gameSettingsRouter.post('/migrate', asyncHandler(migrateFromLocalStorage));

/**
 * @route   GET /api/game-settings/migration-status
 * @desc    Check if localStorage migration has been completed
 * @access  Public
 */
gameSettingsRouter.get('/migration-status', asyncHandler(getMigrationStatus));

export default gameSettingsRouter;
