import { users, userSettings } from '@endzone/database/schema/schema';
import { eq } from 'drizzle-orm';
import { Request, Response } from 'express';

import { getDatabase, initDatabase } from '@/db/connection';
import { NotFoundError, BadRequestError } from '@/middleware/errorHandler';

/**
 * Get user onboarding status
 * @route GET /api/users/:userId/onboarding
 */
export async function getOnboardingStatus(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { userId } = req.params;

  if (!userId) {
    throw new Error('User ID is required');
  }

  // Type assertion for userId since we've verified it's defined
  const userIdStr = userId as string;

  // Check if user exists
  const user = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userIdStr))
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
    .where(eq(userSettings.userId, userIdStr))
    .limit(1);

  if (settings.length === 0) {
    // Return default onboarding status if settings don't exist
    res.json({
      success: true,
      data: {
        userId: userIdStr,
        hasCompletedTutorial: false,
        tutorialProgress: null,
        lastTutorialStep: null,
      },
    });
    return;
  }

  const setting = settings[0];
  if (!setting) {
    res.json({
      success: true,
      data: {
        userId: userIdStr,
        hasCompletedTutorial: false,
        tutorialProgress: null,
        lastTutorialStep: null,
      },
    });
    return;
  }

  // Parse tutorialProgress JSON if it exists
  let parsedProgress = null;
  if (setting.tutorialProgress) {
    try {
      parsedProgress = JSON.parse(setting.tutorialProgress);
    } catch {
      // If parsing fails, return null
      parsedProgress = null;
    }
  }

  res.json({
    success: true,
    data: {
      userId: userIdStr,
      hasCompletedTutorial: setting.hasCompletedTutorial,
      tutorialProgress: parsedProgress,
      lastTutorialStep: setting.lastTutorialStep,
    },
  });
}

/**
 * Update user onboarding progress
 * @route PUT /api/users/:userId/onboarding
 */
export async function updateOnboardingProgress(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { userId } = req.params;

  if (!userId) {
    throw new Error('User ID is required');
  }

  const userIdStr = userId as string;
  const { tutorialProgress, lastTutorialStep } = req.body;

  // Validate that at least one field is provided
  if (tutorialProgress === undefined && lastTutorialStep === undefined) {
    throw BadRequestError(
      'At least one field (tutorialProgress or lastTutorialStep) must be provided'
    );
  }

  // Check if user exists
  const user = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userIdStr))
    .limit(1);

  if (user.length === 0) {
    throw NotFoundError(`User with ID '${userIdStr}' not found`);
  }

  // Check if settings exist
  const existingSettings = await db
    .select({ id: userSettings.id })
    .from(userSettings)
    .where(eq(userSettings.userId, userIdStr))
    .limit(1);

  if (existingSettings.length === 0) {
    throw NotFoundError(
      `Settings for user '${userIdStr}' not found. Please ensure user settings exist before updating onboarding.`
    );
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
      } catch {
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
  await db.update(userSettings).set(updateData).where(eq(userSettings.userId, userIdStr));

  // Fetch updated settings
  const updatedSettings = await db
    .select({
      hasCompletedTutorial: userSettings.hasCompletedTutorial,
      tutorialProgress: userSettings.tutorialProgress,
      lastTutorialStep: userSettings.lastTutorialStep,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userIdStr))
    .limit(1);

  const updated = updatedSettings[0];
  if (!updated) {
    throw new Error('Failed to fetch updated settings');
  }

  // Parse tutorialProgress JSON
  let parsedProgress = null;
  if (updated.tutorialProgress) {
    try {
      parsedProgress = JSON.parse(updated.tutorialProgress);
    } catch {
      parsedProgress = null;
    }
  }

  res.json({
    success: true,
    data: {
      message: 'Onboarding progress updated successfully',
      userId: userIdStr,
      hasCompletedTutorial: updated.hasCompletedTutorial,
      tutorialProgress: parsedProgress,
      lastTutorialStep: updated.lastTutorialStep,
    },
  });
}

/**
 * Mark tutorial as complete
 * @route POST /api/users/:userId/onboarding/complete
 */
export async function completeOnboarding(req: Request, res: Response): Promise<void> {
  initDatabase();
  const db = getDatabase();

  if (!db) {
    throw new Error('Database not initialized');
  }

  const { userId } = req.params;

  if (!userId) {
    throw new Error('User ID is required');
  }

  const userIdStr = userId as string;

  // Check if user exists
  const user = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userIdStr))
    .limit(1);

  if (user.length === 0) {
    throw NotFoundError(`User with ID '${userIdStr}' not found`);
  }

  // Check if settings exist
  const existingSettings = await db
    .select({ id: userSettings.id })
    .from(userSettings)
    .where(eq(userSettings.userId, userIdStr))
    .limit(1);

  if (existingSettings.length === 0) {
    throw NotFoundError(
      `Settings for user '${userIdStr}' not found. Please ensure user settings exist before completing onboarding.`
    );
  }

  // Update settings to mark tutorial as complete
  const now = new Date().toISOString();
  await db
    .update(userSettings)
    .set({
      hasCompletedTutorial: true,
      updatedAt: now,
    })
    .where(eq(userSettings.userId, userIdStr));

  // Fetch updated settings
  const updatedSettings = await db
    .select({
      hasCompletedTutorial: userSettings.hasCompletedTutorial,
      tutorialProgress: userSettings.tutorialProgress,
      lastTutorialStep: userSettings.lastTutorialStep,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userIdStr))
    .limit(1);

  const updated = updatedSettings[0];
  if (!updated) {
    throw new Error('Failed to fetch updated settings');
  }

  // Parse tutorialProgress JSON
  let parsedProgress = null;
  if (updated.tutorialProgress) {
    try {
      parsedProgress = JSON.parse(updated.tutorialProgress);
    } catch {
      parsedProgress = null;
    }
  }

  res.json({
    success: true,
    data: {
      message: 'Tutorial marked as complete',
      userId: userIdStr,
      hasCompletedTutorial: updated.hasCompletedTutorial,
      tutorialProgress: parsedProgress,
      lastTutorialStep: updated.lastTutorialStep,
    },
  });
}
