import { Router, Request, Response } from 'express';

import {
  getOnboardingStatus,
  updateOnboardingProgress,
  completeOnboarding,
} from '@/controllers/onboardingController/onboardingController';
import {
  getProfile,
  updateProfile,
  getSettings,
  updateSettings,
} from '@/controllers/userProfileController/userProfileController';
import {
  getUserTeam,
  setUserTeam,
  updateUserTeam,
  removeUserTeam,
  createUser,
  getUserById,
} from '@/controllers/userTeamController/userTeamController';
import { asyncHandler } from '@/middleware/asyncHandler';
import { syncUserFromSupabase, ensureUserSettings } from '@/services/userSyncService';

export const usersRouter = Router();

/**
 * @route   POST /api/users/sync
 * @desc    Sync a Supabase authenticated user to local database
 * @access  Public
 */
usersRouter.post(
  '/sync',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const { supabaseUserId } = req.body;

      if (!supabaseUserId) {
        res.status(400).json({
          success: false,
          error: { message: 'supabaseUserId is required', statusCode: 400 },
        });
        return;
      }

      // Validate UUID format
      const isValidUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        supabaseUserId
      );
      if (!isValidUUID) {
        res.status(400).json({
          success: false,
          error: { message: 'Invalid Supabase user ID format', statusCode: 400 },
        });
        return;
      }

      const syncResult = await syncUserFromSupabase(supabaseUserId);

      if (!syncResult.success) {
        res.status(500).json({
          success: false,
          error: { message: syncResult.error || 'Failed to sync user', statusCode: 500 },
        });
        return;
      }

      // Also ensure user settings exist
      await ensureUserSettings(supabaseUserId);

      res.status(syncResult.created ? 201 : 200).json({
        success: true,
        data: {
          message: syncResult.created ? 'User synced successfully' : 'User already synced',
          user: syncResult.user,
          created: syncResult.created,
        },
      });
    } catch (error) {
      throw error;
    }
  })
);

/**
 * @route   POST /api/users
 * @desc    Create a new user
 * @access  Public
 */
usersRouter.post('/', asyncHandler(createUser));

/**
 * @route   GET /api/users/:userId
 * @desc    Get user by ID
 * @access  Public
 */
usersRouter.get('/:userId', asyncHandler(getUserById));

/**
 * @route   GET /api/users/:userId/profile
 * @desc    Get user profile with settings and favorite team
 * @access  Public
 */
usersRouter.get('/:userId/profile', asyncHandler(getProfile));

/**
 * @route   PUT /api/users/:userId/profile
 * @desc    Update user profile (username, email, displayName, avatarUrl)
 * @access  Public
 */
usersRouter.put('/:userId/profile', asyncHandler(updateProfile));

/**
 * @route   GET /api/users/:userId/settings
 * @desc    Get user settings (theme, sound, notifications, etc.)
 * @access  Public
 */
usersRouter.get('/:userId/settings', asyncHandler(getSettings));

/**
 * @route   PUT /api/users/:userId/settings
 * @desc    Update user settings
 * @access  Public
 */
usersRouter.put('/:userId/settings', asyncHandler(updateSettings));

/**
 * @route   GET /api/users/:userId/team
 * @desc    Get user's favorite team
 * @access  Public
 */
usersRouter.get('/:userId/team', asyncHandler(getUserTeam));

/**
 * @route   POST /api/users/:userId/team
 * @desc    Set user's favorite team (create association)
 * @access  Public
 */
usersRouter.post('/:userId/team', asyncHandler(setUserTeam));

/**
 * @route   PUT /api/users/:userId/team
 * @desc    Update user's favorite team
 * @access  Public
 */
usersRouter.put('/:userId/team', asyncHandler(updateUserTeam));

/**
 * @route   DELETE /api/users/:userId/team
 * @desc    Remove user's favorite team
 * @access  Public
 */
usersRouter.delete('/:userId/team', asyncHandler(removeUserTeam));

/**
 * @route   GET /api/users/:userId/onboarding
 * @desc    Get user onboarding status and tutorial progress
 * @access  Public
 */
usersRouter.get('/:userId/onboarding', asyncHandler(getOnboardingStatus));

/**
 * @route   PUT /api/users/:userId/onboarding
 * @desc    Update user tutorial progress
 * @access  Public
 */
usersRouter.put('/:userId/onboarding', asyncHandler(updateOnboardingProgress));

/**
 * @route   POST /api/users/:userId/onboarding/complete
 * @desc    Mark tutorial as complete
 * @access  Public
 */
usersRouter.post('/:userId/onboarding/complete', asyncHandler(completeOnboarding));

export default usersRouter;
