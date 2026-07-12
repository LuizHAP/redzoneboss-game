import { Router } from 'express';

import { databaseRouter } from './database';
import { franchisesRouter } from './franchises';
import { gamesRouter } from './games';
import { gameSettingsRouter } from './gameSettings';
import { healthRouter } from './health';
import { ovrRouter } from './ovr';
import { playerDevelopmentRouter } from './playerDevelopment';
import { playerStatsRouter } from './playerStats';
import { rostersRouter } from './rosters';
import { scheduleRouter } from './schedule';
import simulationRouter from './simulation';
import { stadiumsRouter } from './stadiums';
import { standingsRouter } from './standings';
import { usersRouter } from './users';

const router = Router();

// Mount routes
router.use('/health', healthRouter);
router.use('/database', databaseRouter);
router.use('/franchises', franchisesRouter);
router.use('/stadiums', stadiumsRouter);
router.use('/users', usersRouter);
router.use('/rosters', rostersRouter);
router.use('/game-settings', gameSettingsRouter);
router.use('/standings', standingsRouter);
router.use('/schedule', scheduleRouter);
router.use('/seasons', scheduleRouter); // Alias for dashboard compatibility
router.use('/games', gamesRouter);
router.use('/simulation', simulationRouter);
router.use('/ovr', ovrRouter);
router.use('/player-stats', playerStatsRouter);
router.use('/player-development', playerDevelopmentRouter);

// Add more routes here as the application grows:
// router.use('/players', playersRouter);

export default router;
