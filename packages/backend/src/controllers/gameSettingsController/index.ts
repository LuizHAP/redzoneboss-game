import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { getDatabase, initDatabase } from '@/db/connection';
import { gameSettings, teams } from '@/db/schema';
import { BadRequestError } from '@/middleware/errorHandler';

/**
 * Selected franchise data structure
 * Matches the frontend SelectedFranchise interface
 */
interface SelectedFranchiseData {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  conference: 'AFC' | 'NFC';
  division: 'North' | 'South' | 'East' | 'West';
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
}

/**
 * Game Settings Controller
 * Handles game settings endpoints including selected franchise persistence
 */
export class GameSettingsController {
  /**
   * Get current game settings including selected franchise
   * @route GET /api/game-settings
   */
  static getSettings = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase() as any;

      if (!db) {
        throw new Error('Database not initialized');
      }

      // Get or create default settings
      let settings = await db
        .select()
        .from(gameSettings)
        .where(eq(gameSettings.id, 'default'))
        .limit(1);

      // Create default settings if they don't exist
      if (settings.length === 0) {
        const now = new Date().toISOString();
        await db.insert(gameSettings).values({
          id: 'default',
          localStorageMigrated: false,
          createdAt: now,
          updatedAt: now,
        });

        settings = await db
          .select()
          .from(gameSettings)
          .where(eq(gameSettings.id, 'default'))
          .limit(1);
      }

      const currentSettings = settings[0];

      // Parse cached franchise data if available
      let selectedFranchise: SelectedFranchiseData | null = null;
      if (currentSettings.selectedFranchiseData) {
        try {
          selectedFranchise = JSON.parse(currentSettings.selectedFranchiseData);
        } catch {
          // Invalid JSON, will need to fetch from database
          selectedFranchise = null;
        }
      }

      // If we have a franchise ID but no cached data, fetch it
      if (currentSettings.selectedFranchiseId && !selectedFranchise) {
        const team = await db
          .select({
            id: teams.id,
            name: teams.name,
            city: teams.city,
            abbreviation: teams.abbreviation,
            conference: teams.conference,
            division: teams.division,
            primaryColor: teams.primaryColor,
            secondaryColor: teams.secondaryColor,
            logoUrl: teams.logoUrl,
          })
          .from(teams)
          .where(eq(teams.id, currentSettings.selectedFranchiseId))
          .limit(1);

        if (team.length > 0) {
          selectedFranchise = team[0] as SelectedFranchiseData;

          // Update cache for future requests
          await db
            .update(gameSettings)
            .set({
              selectedFranchiseData: JSON.stringify(selectedFranchise),
              updatedAt: new Date().toISOString(),
            })
            .where(eq(gameSettings.id, 'default'));
        }
      }

      res.json({
        success: true,
        data: {
          selectedFranchise,
          localStorageMigrated: currentSettings.localStorageMigrated,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get selected franchise
   * @route GET /api/game-settings/franchise
   */
  static getFranchise = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase() as any;

      if (!db) {
        throw new Error('Database not initialized');
      }

      // Get settings
      const settings = await db
        .select()
        .from(gameSettings)
        .where(eq(gameSettings.id, 'default'))
        .limit(1);

      if (settings.length === 0 || !settings[0].selectedFranchiseId) {
        res.json({
          success: true,
          data: {
            selectedFranchise: null,
          },
        });
        return;
      }

      const currentSettings = settings[0];

      // Try to use cached data first
      if (currentSettings.selectedFranchiseData) {
        try {
          const cachedFranchise = JSON.parse(currentSettings.selectedFranchiseData);
          res.json({
            success: true,
            data: {
              selectedFranchise: cachedFranchise,
            },
          });
          return;
        } catch {
          // Invalid JSON, fetch from database
        }
      }

      // Fetch fresh data from teams table
      let selectedFranchise: SelectedFranchiseData | null = null;

      if (currentSettings.selectedFranchiseId) {
        const team = await db
          .select({
            id: teams.id,
            name: teams.name,
            city: teams.city,
            abbreviation: teams.abbreviation,
            conference: teams.conference,
            division: teams.division,
            primaryColor: teams.primaryColor,
            secondaryColor: teams.secondaryColor,
            logoUrl: teams.logoUrl,
          })
          .from(teams)
          .where(eq(teams.id, currentSettings.selectedFranchiseId))
          .limit(1);

        selectedFranchise = team.length > 0 ? (team[0] as SelectedFranchiseData) : null;
      }

      res.json({
        success: true,
        data: {
          selectedFranchise,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Set selected franchise
   * @route PUT /api/game-settings/franchise
   */
  static setFranchise = async (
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

      const { franchiseId, franchiseData } = req.body;

      if (!franchiseId) {
        throw BadRequestError('franchiseId is required in request body');
      }

      // Verify the team exists
      const team = await db
        .select({
          id: teams.id,
          name: teams.name,
          city: teams.city,
          abbreviation: teams.abbreviation,
          conference: teams.conference,
          division: teams.division,
          primaryColor: teams.primaryColor,
          secondaryColor: teams.secondaryColor,
          logoUrl: teams.logoUrl,
        })
        .from(teams)
        .where(eq(teams.id, franchiseId))
        .limit(1);

      if (team.length === 0) {
        throw BadRequestError(`Team with ID '${franchiseId}' not found`);
      }

      const selectedFranchise = team[0] as SelectedFranchiseData;

      // Use provided franchise data or build from team data
      const dataToCache = franchiseData || selectedFranchise;

      const now = new Date().toISOString();

      // Check if default settings exist
      const existingSettings = await db
        .select({ id: gameSettings.id })
        .from(gameSettings)
        .where(eq(gameSettings.id, 'default'))
        .limit(1);

      if (existingSettings.length === 0) {
        // Insert new settings
        await db.insert(gameSettings).values({
          id: 'default',
          selectedFranchiseId: franchiseId,
          selectedFranchiseData: JSON.stringify(dataToCache),
          localStorageMigrated: true,
          createdAt: now,
          updatedAt: now,
        });
      } else {
        // Update existing settings
        await db
          .update(gameSettings)
          .set({
            selectedFranchiseId: franchiseId,
            selectedFranchiseData: JSON.stringify(dataToCache),
            updatedAt: now,
          })
          .where(eq(gameSettings.id, 'default'));
      }

      res.json({
        success: true,
        data: {
          message: 'Franchise selection saved successfully',
          selectedFranchise: dataToCache,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Clear selected franchise
   * @route DELETE /api/game-settings/franchise
   */
  static clearFranchise = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase() as any;

      if (!db) {
        throw new Error('Database not initialized');
      }

      const now = new Date().toISOString();

      // Update settings to clear franchise
      await db
        .update(gameSettings)
        .set({
          selectedFranchiseId: null,
          selectedFranchiseData: null,
          updatedAt: now,
        })
        .where(eq(gameSettings.id, 'default'));

      res.json({
        success: true,
        data: {
          message: 'Franchise selection cleared successfully',
          selectedFranchise: null,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Migrate franchise data from localStorage
   * This endpoint is called once by the frontend to migrate existing localStorage data
   * @route POST /api/game-settings/migrate
   */
  static migrateFromLocalStorage = async (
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

      const { franchiseData } = req.body;

      // Check if migration already happened
      const settings = await db
        .select()
        .from(gameSettings)
        .where(eq(gameSettings.id, 'default'))
        .limit(1);

      const now = new Date().toISOString();

      if (settings.length === 0) {
        // Create settings with migrated data
        const newSettings: {
          id: string;
          localStorageMigrated: boolean;
          createdAt: string;
          updatedAt: string;
          selectedFranchiseId?: string;
          selectedFranchiseData?: string;
        } = {
          id: 'default',
          localStorageMigrated: true,
          createdAt: now,
          updatedAt: now,
        };

        if (franchiseData && franchiseData.id) {
          // Verify the franchise exists
          const team = await db
            .select({ id: teams.id })
            .from(teams)
            .where(eq(teams.id, franchiseData.id))
            .limit(1);

          if (team.length > 0) {
            newSettings.selectedFranchiseId = franchiseData.id;
            newSettings.selectedFranchiseData = JSON.stringify(franchiseData);
          }
        }

        await db.insert(gameSettings).values(newSettings);

        res.json({
          success: true,
          data: {
            message: 'Migration completed successfully',
            migrated: true,
            hasFranchise: !!newSettings.selectedFranchiseId,
          },
        });
        return;
      }

      // Settings exist, check if already migrated
      if (settings[0].localStorageMigrated) {
        res.json({
          success: true,
          data: {
            message: 'Migration already completed',
            migrated: false,
            alreadyMigrated: true,
          },
        });
        return;
      }

      // Perform migration - only if database doesn't already have a franchise
      if (!settings[0].selectedFranchiseId && franchiseData && franchiseData.id) {
        // Verify the franchise exists
        const team = await db
          .select({ id: teams.id })
          .from(teams)
          .where(eq(teams.id, franchiseData.id))
          .limit(1);

        if (team.length > 0) {
          await db
            .update(gameSettings)
            .set({
              selectedFranchiseId: franchiseData.id,
              selectedFranchiseData: JSON.stringify(franchiseData),
              localStorageMigrated: true,
              updatedAt: now,
            })
            .where(eq(gameSettings.id, 'default'));

          res.json({
            success: true,
            data: {
              message: 'Migration completed successfully',
              migrated: true,
              hasFranchise: true,
            },
          });
          return;
        }
      }

      // Mark as migrated even if no data to migrate
      await db
        .update(gameSettings)
        .set({
          localStorageMigrated: true,
          updatedAt: now,
        })
        .where(eq(gameSettings.id, 'default'));

      res.json({
        success: true,
        data: {
          message: 'Migration marked as complete',
          migrated: true,
          hasFranchise: !!settings[0].selectedFranchiseId,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Check migration status
   * @route GET /api/game-settings/migration-status
   */
  static getMigrationStatus = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      initDatabase();
      const db = getDatabase() as any;

      if (!db) {
        throw new Error('Database not initialized');
      }

      const settings = await db
        .select({
          localStorageMigrated: gameSettings.localStorageMigrated,
          hasSelectedFranchise: gameSettings.selectedFranchiseId,
        })
        .from(gameSettings)
        .where(eq(gameSettings.id, 'default'))
        .limit(1);

      if (settings.length === 0) {
        res.json({
          success: true,
          data: {
            migrated: false,
            hasFranchise: false,
          },
        });
        return;
      }

      res.json({
        success: true,
        data: {
          migrated: settings[0].localStorageMigrated,
          hasFranchise: !!settings[0].hasSelectedFranchise,
        },
      });
    } catch (error) {
      next(error);
    }
  };
}

export default GameSettingsController;
