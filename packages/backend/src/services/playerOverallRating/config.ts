import type { PositionWeights, OVRConfig } from './types';

/**
 * Default OVR calculation configuration
 */
export const DEFAULT_OVR_CONFIG: OVRConfig = {
  minRating: 40,
  maxRating: 99,
  roundToInteger: true,
};

/**
 * Position-specific attribute weights for OVR calculation
 * Weights must sum to 1.0 for each position
 */
export const POSITION_WEIGHTS: Record<string, PositionWeights> = {
  // Quarterback: Emphasizes passing abilities
  QB: {
    armStrength: 0.15,
    accuracy: 0.30,
    vision: 0.20,
    composure: 0.15,
    scrambling: 0.10,
    decisionMaking: 0.10,
  },

  // Running Back: Balanced between rushing and receiving
  RB: {
    speed: 0.20,
    power: 0.20,
    vision: 0.15,
    elusiveness: 0.20,
    catching: 0.15,
    passBlocking: 0.10,
  },

  // Fullback: Focus on blocking and power
  FB: {
    speed: 0.10,
    power: 0.25,
    vision: 0.15,
    elusiveness: 0.10,
    catching: 0.10,
    passBlocking: 0.30,
  },

  // Wide Receiver: Receiving and route running focused
  WR: {
    speed: 0.25,
    routeRunning: 0.25,
    catching: 0.25,
    release: 0.10,
    yac: 0.10,
    jumpBall: 0.05,
  },

  // Tight End: Balanced receiver-blocker
  TE: {
    speed: 0.15,
    routeRunning: 0.20,
    catching: 0.25,
    blocking: 0.25,
    yac: 0.15,
  },

  // Offensive Line (LT, LG, C, RG, RT): Protection specialists
  LT: {
    runBlocking: 0.20,
    passBlocking: 0.40,
    strength: 0.25,
    awareness: 0.15,
  },

  LG: {
    runBlocking: 0.30,
    passBlocking: 0.30,
    strength: 0.25,
    awareness: 0.15,
  },

  C: {
    runBlocking: 0.25,
    passBlocking: 0.25,
    strength: 0.20,
    awareness: 0.30,
  },

  RG: {
    runBlocking: 0.30,
    passBlocking: 0.30,
    strength: 0.25,
    awareness: 0.15,
  },

  RT: {
    runBlocking: 0.25,
    passBlocking: 0.35,
    strength: 0.25,
    awareness: 0.15,
  },

  // Defensive Line (DE, DT, NT): Pass rush and run stop
  DE: {
    passRush: 0.35,
    runStop: 0.25,
    strength: 0.20,
    speed: 0.20,
  },

  DT: {
    passRush: 0.25,
    runStop: 0.35,
    strength: 0.30,
    speed: 0.10,
  },

  NT: {
    passRush: 0.15,
    runStop: 0.40,
    strength: 0.35,
    speed: 0.10,
  },

  // Linebackers (OLB, ILB, MLB): Versatile defenders
  OLB: {
    tackling: 0.25,
    coverage: 0.20,
    passRush: 0.25,
    runStop: 0.20,
    awareness: 0.10,
  },

  ILB: {
    tackling: 0.30,
    coverage: 0.15,
    passRush: 0.10,
    runStop: 0.30,
    awareness: 0.15,
  },

  MLB: {
    tackling: 0.30,
    coverage: 0.15,
    passRush: 0.10,
    runStop: 0.30,
    awareness: 0.15,
  },

  // Defensive Backs (CB, FS, SS): Coverage specialists
  CB: {
    coverage: 0.35,
    tackling: 0.15,
    ballHawk: 0.20,
    speed: 0.20,
    press: 0.10,
  },

  FS: {
    coverage: 0.30,
    tackling: 0.20,
    ballHawk: 0.25,
    speed: 0.15,
    press: 0.10,
  },

  SS: {
    coverage: 0.25,
    tackling: 0.30,
    ballHawk: 0.20,
    speed: 0.15,
    press: 0.10,
  },

  // Special Teams
  K: {
    kickPower: 0.35,
    accuracy: 0.50,
    clutch: 0.15,
  },

  P: {
    kickPower: 0.40,
    accuracy: 0.40,
    hangTime: 0.20,
  },

  LS: {
    accuracy: 0.60,
    strength: 0.25,
    awareness: 0.15,
  },
};

/**
 * Validates that position weights sum to 1.0
 */
export function validatePositionWeights(): void {
  for (const [position, weights] of Object.entries(POSITION_WEIGHTS)) {
    const sum = Object.values(weights).reduce((acc, weight) => acc + weight, 0);
    const roundedSum = Math.round(sum * 100) / 100;

    if (roundedSum !== 1.0) {
      throw new Error(
        `Position ${position} weights sum to ${roundedSum}, expected 1.0`
      );
    }
  }
}

// Validate on module load
validatePositionWeights();
