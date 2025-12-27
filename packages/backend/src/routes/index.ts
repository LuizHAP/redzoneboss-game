import { Router } from 'express';
import { healthRouter } from './health';

const router = Router();

// Mount routes
router.use('/health', healthRouter);

// Add more routes here as the application grows:
// router.use('/teams', teamsRouter);
// router.use('/players', playersRouter);
// router.use('/games', gamesRouter);

export default router;
