import { Router } from 'express';
import { UserTeamController, UserProfileController } from '../controllers';

export const usersRouter = Router();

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

export default usersRouter;
