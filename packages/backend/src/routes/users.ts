import { Router, Request, Response, NextFunction } from 'express';
import { UserTeamController } from '../controllers/userTeamController';
import { UserProfileController } from '../controllers/userProfileController';
import { OnboardingController } from '../controllers/onboardingController';
import { syncUserFromSupabase, ensureUserSettings } from '../services/userSyncService';

export const usersRouter = Router();

/**
 * @route   POST /api/users/sync
 * @desc    Sync a Supabase authenticated user to local database
 * @access  Public
 */
usersRouter.post('/sync', async (req: Request, res: Response, next: NextFunction) => {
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
    const isValidUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(supabaseUserId);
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
    next(error);
  }
});

/**
 * @route   POST /api/users
 * @desc    Create a new user
 * @access  Public
 */
usersRouter.post('/', UserTeamController.createUser);

/**
 * @route   GET /api/users/:userId
 * @desc    Get user by ID
 * @access  Public
 */
usersRouter.get('/:userId', UserTeamController.getUserById);

/**
 * @route   GET /api/users/:userId/profile
 * @desc    Get user profile with settings and favorite team
 * @access  Public
 */
usersRouter.get('/:userId/profile', UserProfileController.getProfile);

/**
 * @route   PUT /api/users/:userId/profile
 * @desc    Update user profile (username, email, displayName, avatarUrl)
 * @access  Public
 */
usersRouter.put('/:userId/profile', UserProfileController.updateProfile);

/**
 * @route   GET /api/users/:userId/settings
 * @desc    Get user settings (theme, sound, notifications, etc.)
 * @access  Public
 */
usersRouter.get('/:userId/settings', UserProfileController.getSettings);

/**
 * @route   PUT /api/users/:userId/settings
 * @desc    Update user settings
 * @access  Public
 */
usersRouter.put('/:userId/settings', UserProfileController.updateSettings);

/**
 * @route   GET /api/users/:userId/team
 * @desc    Get user's favorite team
 * @access  Public
 */
usersRouter.get('/:userId/team', UserTeamController.getUserTeam);

/**
 * @route   POST /api/users/:userId/team
 * @desc    Set user's favorite team (create association)
 * @access  Public
 */
usersRouter.post('/:userId/team', UserTeamController.setUserTeam);

/**
 * @route   PUT /api/users/:userId/team
 * @desc    Update user's favorite team
 * @access  Public
 */
usersRouter.put('/:userId/team', UserTeamController.updateUserTeam);

/**
 * @route   DELETE /api/users/:userId/team
 * @desc    Remove user's favorite team
 * @access  Public
 */
usersRouter.delete('/:userId/team', UserTeamController.removeUserTeam);

/**
 * @route   GET /api/users/:userId/onboarding
 * @desc    Get user onboarding status and tutorial progress
 * @access  Public
 */
usersRouter.get('/:userId/onboarding', OnboardingController.getOnboardingStatus);

/**
 * @route   PUT /api/users/:userId/onboarding
 * @desc    Update user tutorial progress
 * @access  Public
 */
usersRouter.put('/:userId/onboarding', OnboardingController.updateOnboardingProgress);

/**
 * @route   POST /api/users/:userId/onboarding/complete
 * @desc    Mark tutorial as complete
 * @access  Public
 */
usersRouter.post('/:userId/onboarding/complete', OnboardingController.completeOnboarding);

export default usersRouter;
