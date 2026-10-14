import { env } from '@game/lib/env';

/**
 * OVR Service - API calls for player overall rating system
 */

const API_BASE = env.apiUrl;

export interface OVRCalculationResult {
  overallRating: number;
  breakdown: Array<{
    attributeName: string;
    value: number;
    weight: number;
    contribution: number;
  }>;
}

export interface MatchupAnalysis {
  matchup: {
    offensivePlayer: {
      id: string;
      name: string;
      position: string;
      overallRating: number;
    };
    defensivePlayer: {
      id: string;
      name: string;
      position: string;
      overallRating: number;
    };
    advantage: 'offense' | 'defense' | 'even';
    advantagePercentage: number;
    predictedWinProbability: number;
    ovrDifference: number;
  };
  keyFactors: string[];
  recommendation: string;
}

export interface DevelopmentPrediction {
  year: number;
  projectedOVR: number;
  stage: 'rookie' | 'developing' | 'prime' | 'veteran' | 'declining';
}

export interface PlayerPotential {
  currentOVR: number;
  potential: {
    potentialCeiling: number;
    potentialGrade: string;
    yearsToPeak: number;
    developmentRisk: string;
  };
  roomToGrow: number;
}

/**
 * One player's OVR analysis: the card's OVR and the attributes the game plays them with
 */
export async function getPlayerOVRAnalysis(playerId: string): Promise<OVRCalculationResult> {
  const response = await fetch(`${API_BASE}/ovr/player/${encodeURIComponent(playerId)}`);

  if (!response.ok) {
    throw new Error('Failed to load the OVR analysis');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Calculate OVR from player attributes
 */
export async function calculateOVR(
  position: string,
  attributes: Record<string, number>
): Promise<OVRCalculationResult> {
  const response = await fetch(`${API_BASE}/ovr/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ position, attributes }),
  });

  if (!response.ok) {
    throw new Error('Failed to calculate OVR');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Get attribute importance for a position
 */
export async function getAttributeImportance(
  position: string
): Promise<Array<{ attribute: string; weight: number }>> {
  const response = await fetch(`${API_BASE}/ovr/importance/${position}`);

  if (!response.ok) {
    throw new Error('Failed to get attribute importance');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Analyze matchup between two players
 */
export async function analyzeMatchup(
  offensivePlayer: {
    id: string;
    name: string;
    position: string;
    overallRating: number;
  },
  defensivePlayer: {
    id: string;
    name: string;
    position: string;
    overallRating: number;
  }
): Promise<MatchupAnalysis> {
  const response = await fetch(`${API_BASE}/ovr/matchup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ offensivePlayer, defensivePlayer }),
  });

  if (!response.ok) {
    throw new Error('Failed to analyze matchup');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Sort players by OVR
 */
export async function sortPlayersByOVR(
  players: Array<{
    id: string;
    name: string;
    position: string;
    overallRating: number;
    depth: number;
    isStarter: boolean;
  }>
): Promise<typeof players> {
  const response = await fetch(`${API_BASE}/ovr/depth-chart/sort`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ players }),
  });

  if (!response.ok) {
    throw new Error('Failed to sort players');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Analyze depth chart quality
 */
export async function analyzeDepthChart(
  position: string,
  players: Array<{
    id: string;
    name: string;
    position: string;
    overallRating: number;
    depth: number;
    isStarter: boolean;
  }>,
  starterCount: number = 1
): Promise<{
  position: string;
  starters: typeof players;
  backups: typeof players;
  averageStarterOVR: number;
  averageBackupOVR: number;
  depthQuality: 'elite' | 'good' | 'average' | 'poor';
}> {
  const response = await fetch(`${API_BASE}/ovr/depth-chart/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ position, players, starterCount }),
  });

  if (!response.ok) {
    throw new Error('Failed to analyze depth chart');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Predict player development over years
 */
export async function predictDevelopment(
  player: {
    id: string;
    name: string;
    position: string;
    age: number;
    overallRating: number;
    experience: number;
    attributes: Record<string, number>;
  },
  yearsAhead: number = 5
): Promise<DevelopmentPrediction[]> {
  const response = await fetch(`${API_BASE}/ovr/development/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ player, yearsAhead }),
  });

  if (!response.ok) {
    throw new Error('Failed to predict development');
  }

  const data = await response.json();
  return data.data;
}

/**
 * Calculate player potential
 */
export async function calculatePotential(player: {
  id: string;
  name: string;
  position: string;
  age: number;
  overallRating: number;
  experience: number;
  attributes: Record<string, number>;
}): Promise<PlayerPotential> {
  const response = await fetch(`${API_BASE}/ovr/development/potential`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ player }),
  });

  if (!response.ok) {
    throw new Error('Failed to calculate potential');
  }

  const data = await response.json();
  return data.data;
}
