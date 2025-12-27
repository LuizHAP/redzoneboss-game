import { Router } from 'express';
import { healthRouter } from './health';
import { databaseRouter } from './database';
import { franchisesRouter } from './franchises';
import { stadiumsRouter } from './stadiums';
import { usersRouter } from './users';

const router = Router();

// Mount routes
router.use('/health', healthRouter);
router.use('/database', databaseRouter);
router.use('/franchises', franchisesRouter);
router.use('/stadiums', stadiumsRouter);
router.use('/users', usersRouter);

// Add more routes here as the application grows:
// router.use('/players', playersRouter);
// router.use('/games', gamesRouter);

export default router;
