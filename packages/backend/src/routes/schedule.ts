import { Router } from 'express';
import { ScheduleController } from '@/controllers/scheduleController';

const router = Router();

/**
 * Schedule Routes
 * Handles season schedule, playoffs, and game management
 */

// Season management
router.post('/season', ScheduleController.createSeason);
router.get('/season/current', ScheduleController.getCurrentSeason);
router.put('/season/current', ScheduleController.setCurrentSeason);
// Alias for /api/seasons/current (dashboard compatibility)
router.get('/current', ScheduleController.getCurrentSeason);
router.put('/current', ScheduleController.setCurrentSeason);

// Schedule generation
router.post('/generate', ScheduleController.generateSchedule);

// Schedule viewing
router.get('/week/:week', ScheduleController.getWeekSchedule);
router.get('/week/:week/live-status', ScheduleController.getWeekGamesLiveStatus);
router.get('/week/:week/live-status-enhanced', ScheduleController.getWeekGamesLiveStatusEnhanced);
router.get('/team/:teamId', ScheduleController.getTeamSchedule);

// Game management
router.post('/game/:gameId/simulate', ScheduleController.simulateGame);
router.post('/game/:gameId/save-live-result', ScheduleController.saveLiveGameResult);
router.post('/game/:gameId/reset', ScheduleController.resetGame);
router.post('/week/:week/simulate-background', ScheduleController.simulateWeekBackgroundGames);
router.post('/advance-week', ScheduleController.advanceWeek);

// Background simulation (gradual play-by-play)
router.post('/week/:week/start-background-simulation', ScheduleController.startBackgroundSimulation);
router.post('/week/:week/stop-background-simulation', ScheduleController.stopBackgroundSimulation);
router.post('/week/:week/accelerate-background-simulation', ScheduleController.accelerateBackgroundSimulation);
router.post('/week/:week/pause-background-simulation', ScheduleController.pauseBackgroundSimulation);
router.post('/week/:week/resume-background-simulation', ScheduleController.resumeBackgroundSimulation);

// Playoffs
router.get('/playoffs/seeding', ScheduleController.getPlayoffSeeding);
router.post('/playoffs/generate', ScheduleController.generatePlayoffBracket);
router.get('/playoffs/bracket', ScheduleController.getPlayoffBracket);

// Development tools
router.post('/reset-season', ScheduleController.resetSeason);

export { router as scheduleRouter };
