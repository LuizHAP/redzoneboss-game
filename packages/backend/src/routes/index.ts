import { Router } from 'express';
import { healthRouter } from './health';
import { databaseRouter } from './database';
import { franchisesRouter } from './franchises';
import { stadiumsRouter } from './stadiums';
import { usersRouter } from './users';
import { rostersRouter } from './rosters';
import { gameSettingsRouter } from './gameSettings';
import { standingsRouter } from './standings';
import { scheduleRouter } from './schedule';
import { gamesRouter } from './games';
import simulationRouter from './simulation';
import { ovrRouter } from './ovr';
import { playerStatsRouter } from './playerStats';
import { playerDevelopmentRouter } from './playerDevelopment';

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
