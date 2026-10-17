import { teams, games, seasons, players } from '@endzone/database/schema/schema';
import request from 'supertest';
import { describe, it, expect, beforeAll } from 'vitest';

import { getDatabase } from '@/db/connection';
import { app } from '@/server';
import { initTestDatabase } from '@/tests/testDatabase';

/**
 * API Compatibility Tests
 *
 * Verifies that service layer extraction maintains backward compatibility.
 * Tests response formats without asserting exact values (which vary).
 */
describe('API Compatibility Tests', () => {
  let db: ReturnType<typeof getDatabase>;

  beforeAll(async () => {
    // Hermetic in-memory DB: real migrations + seed data.
    db = await initTestDatabase();

    // The seed populates stadiums/teams/players/seasons but not games, so
    // insert one game the Games endpoints can read back.
    const season = (await db.select().from(seasons).limit(1))[0];
    const teamRows = await db.select().from(teams).limit(2);
    if (season && teamRows.length === 2) {
      await db.insert(games).values({
        id: 'test-game-1',
        homeTeamId: teamRows[0]!.id,
        awayTeamId: teamRows[1]!.id,
        stadiumId: teamRows[0]!.stadiumId!,
        seasonId: season.id,
        scheduledDate: new Date().toISOString(),
        week: 1,
        status: 'scheduled',
        homeScore: 0,
        awayScore: 0,
        quarter: 0,
        timeRemaining: '15:00',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  });

  // Helper function to ensure db is non-null in tests
  function getDb() {
    if (!db) throw new Error('Database not available');
    return db;
  }

  describe('Schedule Endpoints', () => {
    it('GET /api/schedule/week/:week returns valid response structure', async () => {
      const response = await request(app)
        .get('/api/schedule/week/1')
        .expect('Content-Type', /json/)
        .expect(200);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('week', 1);
      expect(response.body.data).toHaveProperty('games');
      expect(Array.isArray(response.body.data.games)).toBe(true);
      expect(response.body.data).toHaveProperty('count');
    });

    it('GET /api/schedule/team/:teamId returns team schedule', async () => {
      // Get a valid team ID
      const teamList = await getDb().select().from(teams).limit(1);
      expect(teamList.length).toBeGreaterThan(0);

      const teamId = teamList[0]!.id;

      const response = await request(app)
        .get(`/api/schedule/team/${teamId}`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('team');
      expect(response.body.data).toHaveProperty('games');
      expect(response.body.data).toHaveProperty('record');
      expect(response.body.data.record).toHaveProperty('wins');
      expect(response.body.data.record).toHaveProperty('losses');
      expect(response.body.data.record).toHaveProperty('ties');
    });
  });

  describe('Standings Endpoints', () => {
    it('GET /api/standings returns division rankings', async () => {
      const response = await request(app)
        .get('/api/standings')
        .expect('Content-Type', /json/)
        .expect(200);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('standings');
      expect(response.body.data.standings).toHaveProperty('AFC');
      expect(response.body.data.standings).toHaveProperty('NFC');
      expect(response.body.data).toHaveProperty('seasonId');
    });

    it('GET /api/standings/team/:teamId/stats returns team statistics', async () => {
      // Get a valid team ID
      const teamList = await getDb().select().from(teams).limit(1);
      expect(teamList.length).toBeGreaterThan(0);

      const teamId = teamList[0]!.id;

      const response = await request(app)
        .get(`/api/standings/team/${teamId}/stats`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('team');
      expect(response.body.data).toHaveProperty('seasonStats');
      expect(response.body.data).toHaveProperty('aggregateStats');
    });
  });

  describe('Roster Endpoints', () => {
    it('GET /api/rosters/:teamId returns team roster', async () => {
      // Get a valid team ID
      const teamList = await getDb().select().from(teams).limit(1);
      expect(teamList.length).toBeGreaterThan(0);

      const teamId = teamList[0]!.id;

      const response = await request(app)
        .get(`/api/rosters/${teamId}`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('team');
      expect(response.body.data).toHaveProperty('roster');
      expect(response.body.data.roster).toHaveProperty('all');
      expect(response.body.data.roster).toHaveProperty('active');
      expect(response.body.data.roster).toHaveProperty('inactive');
      expect(Array.isArray(response.body.data.roster.all)).toBe(true);
    });

    it('GET /api/rosters/:teamId/salary-cap returns salary cap information', async () => {
      // Get a valid team ID
      const teamList = await getDb().select().from(teams).limit(1);
      expect(teamList.length).toBeGreaterThan(0);

      const teamId = teamList[0]!.id;

      const response = await request(app)
        .get(`/api/rosters/${teamId}/salary-cap`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('salaryCap');
      expect(response.body.data.salaryCap).toHaveProperty('teamCap');
      expect(response.body.data.salaryCap).toHaveProperty('totalCommitted');
      expect(response.body.data.salaryCap).toHaveProperty('capSpace');
    });
  });

  describe('Games Endpoints', () => {
    it('GET /api/games/:gameId returns game object', async () => {
      // Get a valid game ID
      const gameList = await getDb().select().from(games).limit(1);
      expect(gameList.length).toBeGreaterThan(0);

      const gameId = gameList[0]!.id;

      const response = await request(app)
        .get(`/api/games/${gameId}`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data).toHaveProperty('homeTeamId');
      expect(response.body.data).toHaveProperty('awayTeamId');
      expect(response.body.data).toHaveProperty('week');
    });

    it('GET /api/games/:gameId/details returns enhanced game data', async () => {
      // Get a valid game ID
      const gameList = await getDb().select().from(games).limit(1);
      expect(gameList.length).toBeGreaterThan(0);

      const gameId = gameList[0]!.id;

      const response = await request(app)
        .get(`/api/games/${gameId}/details`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('homeTeam');
      expect(response.body.data).toHaveProperty('awayTeam');
      expect(response.body.data).toHaveProperty('stadium');
    });

    it('GET /api/games/:gameId/plays returns play-by-play data', async () => {
      // Get a valid game ID
      const gameList = await getDb().select().from(games).limit(1);
      expect(gameList.length).toBeGreaterThan(0);

      const gameId = gameList[0]!.id;

      const response = await request(app)
        .get(`/api/games/${gameId}/plays`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('gameId');
      expect(response.body.data).toHaveProperty('plays');
      expect(response.body.data).toHaveProperty('totalPlays');
      expect(Array.isArray(response.body.data.plays)).toBe(true);
    });
  });

  describe('Player Stats Endpoints', () => {
    it('GET /api/player-stats/leaders/:seasonId returns stat leaders', async () => {
      // Get a valid season ID
      const seasonList = await getDb().select().from(seasons).limit(1);
      expect(seasonList.length).toBeGreaterThan(0);

      const seasonId = seasonList[0]!.id;

      const response = await request(app)
        .get(`/api/player-stats/leaders/${seasonId}`)
        .expect('Content-Type', /json/)
        .expect(200);

      // Verify response structure
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('passingYards');
      expect(response.body.data).toHaveProperty('rushingYards');
      expect(response.body.data).toHaveProperty('receivingYards');
      expect(response.body.data).toHaveProperty('fieldGoalsMade');
    });

    it('GET /api/player-stats/:playerId/:seasonId returns player stats', async () => {
      // Get valid player and season IDs
      const playerList = await getDb().select().from(players).limit(1);
      const seasonList = await getDb().select().from(seasons).limit(1);
      expect(playerList.length).toBeGreaterThan(0);
      expect(seasonList.length).toBeGreaterThan(0);

      const playerId = playerList[0]!.id;
      const seasonId = seasonList[0]!.id;

      const response = await request(app)
        .get(`/api/player-stats/${playerId}/${seasonId}`)
        .expect('Content-Type', /json/);

      // Accept 404 for players without stats
      expect([200, 404]).toContain(response.status);

      if (response.status === 200) {
        expect(response.body).toHaveProperty('success', true);
        expect(response.body).toHaveProperty('data');
        expect(response.body.data).toHaveProperty('stats');
        expect(response.body.data).toHaveProperty('impact');
      } else {
        expect(response.body).toHaveProperty('success', false);
      }
    });
  });

  describe('Error Handling', () => {
    it('returns 404 for non-existent game', async () => {
      const response = await request(app)
        .get('/api/games/nonexistent-id')
        .expect('Content-Type', /json/)
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
    });

    it('returns 404 for non-existent team', async () => {
      const response = await request(app)
        .get('/api/rosters/nonexistent-id')
        .expect('Content-Type', /json/)
        .expect(404);

      expect(response.body).toHaveProperty('success', false);
    });

    it('returns 400 for invalid request data', async () => {
      const response = await request(app)
        .post('/api/rosters/team-id/transactions/sign')
        .send({}) // Missing required fields
        .expect('Content-Type', /json/)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
    });
  });
});
