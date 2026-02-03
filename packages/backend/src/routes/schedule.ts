import { Router } from 'express';

import {
  generateSchedule,
  getWeekSchedule,
  getTeamSchedule,
  getPlayoffSeeding,
  generatePlayoffBracket,
  getPlayoffBracket,
  createSeason,
  getCurrentSeason,
  setCurrentSeason,
  saveLiveGameResult,
  simulateGame,
  advanceWeek,
  resetSeason,
  simulateWeekBackgroundGames,
  getWeekGamesLiveStatus,
  startBackgroundSimulation,
  stopBackgroundSimulation,
  accelerateBackgroundSimulation,
  pauseBackgroundSimulation,
  resumeBackgroundSimulation,
  getWeekGamesLiveStatusEnhanced,
  resetGame,
} from '@/controllers/scheduleController';

const router = Router();

/**
 * Schedule Routes
 * Handles season schedule, playoffs, and game management
 */

// Season management
router.post('/season', createSeason);
router.get('/season/current', getCurrentSeason);
router.put('/season/current', setCurrentSeason);
// Alias for /api/seasons/current (dashboard compatibility)
router.get('/current', getCurrentSeason);
router.put('/current', setCurrentSeason);

// Schedule generation
router.post('/generate', generateSchedule);

// Schedule viewing
router.get('/week/:week', getWeekSchedule);
router.get('/week/:week/live-status', getWeekGamesLiveStatus);
router.get('/week/:week/live-status-enhanced', getWeekGamesLiveStatusEnhanced);
router.get('/team/:teamId', getTeamSchedule);

// Game management
router.post('/game/:gameId/simulate', simulateGame);
router.post('/game/:gameId/save-live-result', saveLiveGameResult);
router.post('/game/:gameId/reset', resetGame);
router.post('/week/:week/simulate-background', simulateWeekBackgroundGames);
router.post('/advance-week', advanceWeek);

// Background simulation (gradual play-by-play)
router.post('/week/:week/start-background-simulation', startBackgroundSimulation);
router.post('/week/:week/stop-background-simulation', stopBackgroundSimulation);
router.post('/week/:week/accelerate-background-simulation', accelerateBackgroundSimulation);
router.post('/week/:week/pause-background-simulation', pauseBackgroundSimulation);
router.post('/week/:week/resume-background-simulation', resumeBackgroundSimulation);

// Playoffs
router.get('/playoffs/seeding', getPlayoffSeeding);
router.post('/playoffs/generate', generatePlayoffBracket);
router.get('/playoffs/bracket', getPlayoffBracket);

// Development tools
router.post('/reset-season', resetSeason);

export { router as scheduleRouter };
