/**
 * MSW Handlers
 *
 * Mock Service Worker handlers for API mocking in tests.
 */

import { http, HttpResponse } from 'msw';

// Base API URL
const API_URL = 'http://localhost:3001/api';

// Mock data
export const mockTeams = [
  {
    id: 'team-1',
    name: 'Patriots',
    city: 'New England',
    abbreviation: 'NE',
    conference: 'AFC',
    division: 'East',
    logoUrl: '/logos/ne.png',
    primaryColor: '#002244',
    secondaryColor: '#C60C30',
    stadiumId: 'stadium-1',
  },
  {
    id: 'team-2',
    name: 'Cowboys',
    city: 'Dallas',
    abbreviation: 'DAL',
    conference: 'NFC',
    division: 'East',
    logoUrl: '/logos/dal.png',
    primaryColor: '#003594',
    secondaryColor: '#869397',
    stadiumId: 'stadium-2',
  },
  {
    id: 'team-3',
    name: '49ers',
    city: 'San Francisco',
    abbreviation: 'SF',
    conference: 'NFC',
    division: 'West',
    logoUrl: '/logos/sf.png',
    primaryColor: '#AA0000',
    secondaryColor: '#B3995D',
    stadiumId: 'stadium-3',
  },
];

export const mockStadiums = [
  {
    id: 'stadium-1',
    name: 'Gillette Stadium',
    city: 'Foxborough',
    state: 'MA',
    capacity: 65878,
    surfaceType: 'FieldTurf',
    roofType: 'Open',
  },
  {
    id: 'stadium-2',
    name: 'AT&T Stadium',
    city: 'Arlington',
    state: 'TX',
    capacity: 80000,
    surfaceType: 'Matrix Turf',
    roofType: 'Retractable',
  },
  {
    id: 'stadium-3',
    name: "Levi's Stadium",
    city: 'Santa Clara',
    state: 'CA',
    capacity: 68500,
    surfaceType: 'Bermuda Grass',
    roofType: 'Open',
  },
];

export const mockPlayers = [
  {
    id: 'player-1',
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
    teamId: 'team-1',
  },
  {
    id: 'player-2',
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
    teamId: 'team-2',
  },
];

// API Handlers
export const handlers = [
  // Health endpoints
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
        franchises: mockTeams,
        count: mockTeams.length,
      },
    });
  }),

  http.get(`${API_URL}/franchises/:id`, ({ params }) => {
    const { id } = params;
    const team = mockTeams.find((t) => t.id === id);

    if (!team) {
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

    const stadium = mockStadiums.find((s) => s.id === team.stadiumId);

    return HttpResponse.json({
      success: true,
      data: {
        ...team,
        stadium,
      },
    });
  }),

  http.get(`${API_URL}/franchises/:id/stadium`, ({ params }) => {
    const { id } = params;
    const team = mockTeams.find((t) => t.id === id);

    if (!team) {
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

    const stadium = mockStadiums.find((s) => s.id === team.stadiumId);

    return HttpResponse.json({
      success: true,
      data: {
        franchise: { id: team.id, name: team.name },
        stadium,
      },
    });
  }),

  http.get(`${API_URL}/franchises/:id/roster`, ({ params }) => {
    const { id } = params;
    const team = mockTeams.find((t) => t.id === id);

    if (!team) {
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
        franchise: { id: team.id, name: team.name, city: team.city },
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

    const teamsInStadium = mockTeams.filter((t) => t.stadiumId === id);

    return HttpResponse.json({
      success: true,
      data: {
        stadium,
        teams: teamsInStadium,
      },
    });
  }),
];
