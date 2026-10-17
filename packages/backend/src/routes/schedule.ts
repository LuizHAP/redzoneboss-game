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
} from '@/controllers/scheduleController/scheduleController';
import { asyncHandler } from '@/middleware/asyncHandler';

const router = Router();

/**
 * Schedule Routes
 * Handles season schedule, playoffs, and game management
 */

// Season management
router.post('/season', asyncHandler(createSeason));
router.get('/season/current', asyncHandler(getCurrentSeason));
router.put('/season/current', asyncHandler(setCurrentSeason));
// Alias for /api/seasons/current (dashboard compatibility)
router.get('/current', asyncHandler(getCurrentSeason));
router.put('/current', asyncHandler(setCurrentSeason));

// Schedule generation
router.post('/generate', asyncHandler(generateSchedule));

// Schedule viewing
router.get('/week/:week', asyncHandler(getWeekSchedule));
router.get('/team/:teamId', asyncHandler(getTeamSchedule));

// Game management
router.post('/game/:gameId/simulate', asyncHandler(simulateGame));
router.post('/game/:gameId/save-live-result', asyncHandler(saveLiveGameResult));
router.post('/advance-week', asyncHandler(advanceWeek));

// Playoffs
router.get('/playoffs/seeding', asyncHandler(getPlayoffSeeding));
router.post('/playoffs/generate', asyncHandler(generatePlayoffBracket));
router.get('/playoffs/bracket', asyncHandler(getPlayoffBracket));

// Development tools
router.post('/reset-season', asyncHandler(resetSeason));

export { router as scheduleRouter };
