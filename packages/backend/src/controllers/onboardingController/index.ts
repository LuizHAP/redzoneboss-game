import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { getDatabase, initDatabase } from '@/db/connection';
import { users, userSettings } from '@/db/schema';
import { NotFoundError, BadRequestError } from '@/middleware/errorHandler';

/**
 * Onboarding Controller
 * Handles user onboarding and tutorial progress endpoints
 */
export class OnboardingController {
  /**
   * Get user onboarding status
   * @route GET /api/users/:userId/onboarding
   */
  static getOnboardingStatus = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase() as any;

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { userId } = req.params;

      // Check if user exists
      const user = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (user.length === 0) {
        throw NotFoundError(`User with ID '${userId}' not found`);
      }

      // Get onboarding data from user settings
      const settings = await db
        .select({
          hasCompletedTutorial: userSettings.hasCompletedTutorial,
          tutorialProgress: userSettings.tutorialProgress,
          lastTutorialStep: userSettings.lastTutorialStep,
        })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1);

      if (settings.length === 0) {
        // Return default onboarding status if settings don't exist
        res.json({
          success: true,
          data: {
            userId,
            hasCompletedTutorial: false,
            tutorialProgress: null,
            lastTutorialStep: null,
          },
        });
        return;
      }

      // Parse tutorialProgress JSON if it exists
      let parsedProgress = null;
      if (settings[0].tutorialProgress) {
        try {
          parsedProgress = JSON.parse(settings[0].tutorialProgress);
        } catch (e) {
          // If parsing fails, return null
          parsedProgress = null;
        }
      }

      res.json({
        success: true,
        data: {
          userId,
          hasCompletedTutorial: settings[0].hasCompletedTutorial,
          tutorialProgress: parsedProgress,
          lastTutorialStep: settings[0].lastTutorialStep,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update user onboarding progress
   * @route PUT /api/users/:userId/onboarding
   */
  static updateOnboardingProgress = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase() as any;

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { userId } = req.params;
      const { tutorialProgress, lastTutorialStep } = req.body;

      // Validate that at least one field is provided
      if (tutorialProgress === undefined && lastTutorialStep === undefined) {
        throw BadRequestError('At least one field (tutorialProgress or lastTutorialStep) must be provided');
      }

      // Check if user exists
      const user = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (user.length === 0) {
        throw NotFoundError(`User with ID '${userId}' not found`);
      }

      // Check if settings exist
      const existingSettings = await db
        .select({ id: userSettings.id })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1);

      if (existingSettings.length === 0) {
        throw NotFoundError(`Settings for user '${userId}' not found. Please ensure user settings exist before updating onboarding.`);
      }

      // Build update object with only provided fields
      const updateData: Record<string, unknown> = {
        updatedAt: new Date().toISOString(),
      };

      if (tutorialProgress !== undefined) {
        // Validate and stringify tutorialProgress if it's an object
        if (typeof tutorialProgress === 'object' && tutorialProgress !== null) {
          updateData.tutorialProgress = JSON.stringify(tutorialProgress);
        } else if (typeof tutorialProgress === 'string') {
          // Validate it's valid JSON
          try {
            JSON.parse(tutorialProgress);
            updateData.tutorialProgress = tutorialProgress;
          } catch (e) {
            throw BadRequestError('tutorialProgress must be valid JSON');
          }
        } else {
          throw BadRequestError('tutorialProgress must be an object or JSON string');
        }
      }

      if (lastTutorialStep !== undefined) {
        if (typeof lastTutorialStep !== 'string') {
          throw BadRequestError('lastTutorialStep must be a string');
        }
        updateData.lastTutorialStep = lastTutorialStep;
      }

      // Update settings
      await db
        .update(userSettings)
        .set(updateData)
        .where(eq(userSettings.userId, userId));

      // Fetch updated settings
      const updatedSettings = await db
        .select({
          hasCompletedTutorial: userSettings.hasCompletedTutorial,
          tutorialProgress: userSettings.tutorialProgress,
          lastTutorialStep: userSettings.lastTutorialStep,
        })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1);

      // Parse tutorialProgress JSON
      let parsedProgress = null;
      if (updatedSettings[0].tutorialProgress) {
        try {
          parsedProgress = JSON.parse(updatedSettings[0].tutorialProgress);
        } catch (e) {
          parsedProgress = null;
        }
      }

      res.json({
        success: true,
        data: {
          message: 'Onboarding progress updated successfully',
          userId,
          hasCompletedTutorial: updatedSettings[0].hasCompletedTutorial,
          tutorialProgress: parsedProgress,
          lastTutorialStep: updatedSettings[0].lastTutorialStep,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Mark tutorial as complete
   * @route POST /api/users/:userId/onboarding/complete
   */
  static completeOnboarding = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase() as any;

      if (!db) {
        throw new Error('Database not initialized');
      }

      const { userId } = req.params;

      // Check if user exists
      const user = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (user.length === 0) {
        throw NotFoundError(`User with ID '${userId}' not found`);
      }

      // Check if settings exist
      const existingSettings = await db
        .select({ id: userSettings.id })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1);

      if (existingSettings.length === 0) {
        throw NotFoundError(`Settings for user '${userId}' not found. Please ensure user settings exist before completing onboarding.`);
      }

      // Update settings to mark tutorial as complete
      const now = new Date().toISOString();
      await db
        .update(userSettings)
        .set({
          hasCompletedTutorial: true,
          updatedAt: now,
        })
        .where(eq(userSettings.userId, userId));

      // Fetch updated settings
      const updatedSettings = await db
        .select({
          hasCompletedTutorial: userSettings.hasCompletedTutorial,
          tutorialProgress: userSettings.tutorialProgress,
          lastTutorialStep: userSettings.lastTutorialStep,
        })
        .from(userSettings)
        .where(eq(userSettings.userId, userId))
        .limit(1);

      // Parse tutorialProgress JSON
      let parsedProgress = null;
      if (updatedSettings[0].tutorialProgress) {
        try {
          parsedProgress = JSON.parse(updatedSettings[0].tutorialProgress);
        } catch (e) {
          parsedProgress = null;
        }
      }

      res.json({
        success: true,
        data: {
          message: 'Tutorial marked as complete',
          userId,
          hasCompletedTutorial: updatedSettings[0].hasCompletedTutorial,
          tutorialProgress: parsedProgress,
          lastTutorialStep: updatedSettings[0].lastTutorialStep,
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

export default OnboardingController;
