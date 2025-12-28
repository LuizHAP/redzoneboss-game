/**
 * E2E MSW Handlers
 *
 * Mock Service Worker handlers for end-to-end tests.
 * These handlers provide realistic mock data for all API endpoints.
 */

import { http, HttpResponse } from 'msw';

// Base API URL for E2E tests
const API_URL = 'http://localhost:3001/api';

// Mock franchise/team data
export const mockFranchises = [
  {
    id: 'franchise-ne',
    name: 'Patriots',
    city: 'New England',
    abbreviation: 'NE',
    conference: 'AFC',
    division: 'East',
    logoUrl: '/logos/ne.png',
    primaryColor: '#002244',
    secondaryColor: '#C60C30',
    stadiumId: 'stadium-ne',
  },
  {
    id: 'franchise-dal',
    name: 'Cowboys',
    city: 'Dallas',
    abbreviation: 'DAL',
    conference: 'NFC',
    division: 'East',
    logoUrl: '/logos/dal.png',
    primaryColor: '#003594',
    secondaryColor: '#869397',
    stadiumId: 'stadium-dal',
  },
  {
    id: 'franchise-sf',
    name: '49ers',
    city: 'San Francisco',
    abbreviation: 'SF',
    conference: 'NFC',
    division: 'West',
    logoUrl: '/logos/sf.png',
    primaryColor: '#AA0000',
    secondaryColor: '#B3995D',
    stadiumId: 'stadium-sf',
  },
  {
    id: 'franchise-kc',
    name: 'Chiefs',
    city: 'Kansas City',
    abbreviation: 'KC',
    conference: 'AFC',
    division: 'West',
    logoUrl: '/logos/kc.png',
    primaryColor: '#E31837',
    secondaryColor: '#FFB81C',
    stadiumId: 'stadium-kc',
  },
];

// Mock stadium data
export const mockStadiums = [
  {
    id: 'stadium-ne',
    name: 'Gillette Stadium',
    city: 'Foxborough',
    state: 'MA',
    capacity: 65878,
    surfaceType: 'FieldTurf',
    roofType: 'Open',
  },
  {
    id: 'stadium-dal',
    name: 'AT&T Stadium',
    city: 'Arlington',
    state: 'TX',
    capacity: 80000,
    surfaceType: 'Matrix Turf',
    roofType: 'Retractable',
  },
  {
    id: 'stadium-sf',
    name: "Levi's Stadium",
    city: 'Santa Clara',
    state: 'CA',
    capacity: 68500,
    surfaceType: 'Bermuda Grass',
    roofType: 'Open',
  },
  {
    id: 'stadium-kc',
    name: 'Arrowhead Stadium',
    city: 'Kansas City',
    state: 'MO',
    capacity: 76416,
    surfaceType: 'Grass',
    roofType: 'Open',
  },
];

// Mock player roster data
export const mockPlayers = [
  {
    id: 'player-ne-1',
    firstName: 'Mac',
    lastName: 'Jones',
    position: 'QB',
    number: 10,
    age: 25,
    height: 75,
    weight: 217,
    college: 'Alabama',
    experience: 3,
    overallRating: 78,
    salary: 5000000,
    contractYears: 2,
    teamId: 'franchise-ne',
  },
  {
    id: 'player-ne-2',
    firstName: 'Rhamondre',
    lastName: 'Stevenson',
    position: 'RB',
    number: 38,
    age: 25,
    height: 72,
    weight: 227,
    college: 'Oklahoma',
    experience: 3,
    overallRating: 82,
    salary: 3000000,
    contractYears: 3,
    teamId: 'franchise-ne',
  },
  {
    id: 'player-dal-1',
    firstName: 'Dak',
    lastName: 'Prescott',
    position: 'QB',
    number: 4,
    age: 30,
    height: 74,
    weight: 238,
    college: 'Mississippi State',
    experience: 8,
    overallRating: 88,
    salary: 40000000,
    contractYears: 4,
    teamId: 'franchise-dal',
  },
  {
    id: 'player-sf-1',
    firstName: 'Brock',
    lastName: 'Purdy',
    position: 'QB',
    number: 13,
    age: 24,
    height: 73,
    weight: 220,
    college: 'Iowa State',
    experience: 2,
    overallRating: 84,
    salary: 900000,
    contractYears: 2,
    teamId: 'franchise-sf',
  },
  {
    id: 'player-kc-1',
    firstName: 'Patrick',
    lastName: 'Mahomes',
    position: 'QB',
    number: 15,
    age: 28,
    height: 75,
    weight: 230,
    college: 'Texas Tech',
    experience: 7,
    overallRating: 99,
    salary: 45000000,
    contractYears: 10,
    teamId: 'franchise-kc',
  },
];

// E2E Test handlers
export const handlers = [
  // Health check endpoints
  http.get(`${API_URL}/health`, () => {
    return HttpResponse.json({
      success: true,
      data: {
        status: 'healthy',
        app: 'Endzone Simulator',
        version: '1.0.0',
        uptime: 12345,
        timestamp: new Date().toISOString(),
      },
    });
  }),

  http.get(`${API_URL}/health/ready`, () => {
    return HttpResponse.json({
      success: true,
      data: {
        ready: true,
        checks: {
          server: 'ok',
          database: 'ok',
        },
      },
    });
  }),

  http.get(`${API_URL}/health/live`, () => {
    return HttpResponse.json({
      success: true,
      data: {
        live: true,
      },
    });
  }),

  // Franchise endpoints
  http.get(`${API_URL}/franchises`, () => {
    return HttpResponse.json({
      success: true,
      data: {
        franchises: mockFranchises,
        count: mockFranchises.length,
      },
    });
  }),

  http.get(`${API_URL}/franchises/:id`, ({ params }) => {
    const { id } = params;
    const franchise = mockFranchises.find((f) => f.id === id);

    if (!franchise) {
      return HttpResponse.json(
        {
          success: false,
          error: {
            message: `Franchise with ID '${id}' not found`,
            statusCode: 404,
          },
        },
        { status: 404 }
      );
    }

    const stadium = mockStadiums.find((s) => s.id === franchise.stadiumId);

    return HttpResponse.json({
      success: true,
      data: {
        ...franchise,
        stadium,
      },
    });
  }),

  http.get(`${API_URL}/franchises/:id/stadium`, ({ params }) => {
    const { id } = params;
    const franchise = mockFranchises.find((f) => f.id === id);

    if (!franchise) {
      return HttpResponse.json(
        {
          success: false,
          error: {
            message: `Franchise with ID '${id}' not found`,
            statusCode: 404,
          },
        },
        { status: 404 }
      );
    }

    const stadium = mockStadiums.find((s) => s.id === franchise.stadiumId);

    return HttpResponse.json({
      success: true,
      data: {
        franchise: { id: franchise.id, name: franchise.name },
        stadium,
      },
    });
  }),

  http.get(`${API_URL}/franchises/:id/roster`, ({ params }) => {
    const { id } = params;
    const franchise = mockFranchises.find((f) => f.id === id);

    if (!franchise) {
      return HttpResponse.json(
        {
          success: false,
          error: {
            message: `Franchise with ID '${id}' not found`,
            statusCode: 404,
          },
        },
        { status: 404 }
      );
    }

    const roster = mockPlayers.filter((p) => p.teamId === id);

    return HttpResponse.json({
      success: true,
      data: {
        franchise: {
          id: franchise.id,
          name: franchise.name,
          city: franchise.city,
        },
        roster,
        count: roster.length,
      },
    });
  }),

  // Stadium endpoints
  http.get(`${API_URL}/stadiums`, () => {
    return HttpResponse.json({
      success: true,
      data: {
        stadiums: mockStadiums,
        count: mockStadiums.length,
      },
    });
  }),

  http.get(`${API_URL}/stadiums/:id`, ({ params }) => {
    const { id } = params;
    const stadium = mockStadiums.find((s) => s.id === id);

    if (!stadium) {
      return HttpResponse.json(
        {
          success: false,
          error: {
            message: `Stadium with ID '${id}' not found`,
            statusCode: 404,
          },
        },
        { status: 404 }
      );
    }

    const teamsInStadium = mockFranchises.filter((f) => f.stadiumId === id);

    return HttpResponse.json({
      success: true,
      data: {
        stadium,
        teams: teamsInStadium,
      },
    });
  }),
];

export { mockFranchises as franchises, mockStadiums as stadiums, mockPlayers as players };
