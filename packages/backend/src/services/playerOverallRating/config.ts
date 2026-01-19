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
     armStrength: 0.14,
     accuracy: 0.30,
     vision: 0.20,
     composure: 0.10,
     scrambling: 0.09,
     decisionMaking: 0.09,
     changeOfDirection: 0.03,
     injury: 0.05,
   },

  // Running Back: Balanced between rushing and receiving (COD crucial for cuts)
  RB: {
    speed: 0.18,
    power: 0.17,
    vision: 0.13,
    elusiveness: 0.17,
    catching: 0.12,
    passBlocking: 0.08,
    changeOfDirection: 0.10,
    injury: 0.05,
  },

  // Fullback: Focus on blocking and power
  FB: {
    speed: 0.09,
    power: 0.22,
    vision: 0.13,
    elusiveness: 0.09,
    catching: 0.09,
    passBlocking: 0.26,
    changeOfDirection: 0.07,
    injury: 0.05,
  },

  // Wide Receiver: Receiving and route running focused (COD for routes)
  WR: {
    speed: 0.22,
    routeRunning: 0.22,
    catching: 0.22,
    release: 0.09,
    yac: 0.09,
    jumpBall: 0.04,
    changeOfDirection: 0.10,
    injury: 0.02,
  },

  // Tight End: Balanced receiver-blocker
  TE: {
    speed: 0.13,
    routeRunning: 0.18,
    catching: 0.22,
    blocking: 0.22,
    yac: 0.13,
    changeOfDirection: 0.07,
    injury: 0.05,
  },

  // Offensive Line (LT, LG, C, RG, RT): Protection specialists
  LT: {
    runBlocking: 0.18,
    passBlocking: 0.37,
    strength: 0.23,
    awareness: 0.14,
    changeOfDirection: 0.03,
    injury: 0.05,
  },

  LG: {
    runBlocking: 0.27,
    passBlocking: 0.27,
    strength: 0.23,
    awareness: 0.14,
    changeOfDirection: 0.04,
    injury: 0.05,
  },

  C: {
    runBlocking: 0.23,
    passBlocking: 0.23,
    strength: 0.18,
    awareness: 0.27,
    changeOfDirection: 0.02,
    injury: 0.07,
  },

  RG: {
    runBlocking: 0.27,
    passBlocking: 0.27,
    strength: 0.23,
    awareness: 0.14,
    changeOfDirection: 0.04,
    injury: 0.05,
  },

  RT: {
    runBlocking: 0.23,
    passBlocking: 0.32,
    strength: 0.23,
    awareness: 0.14,
    changeOfDirection: 0.03,
    injury: 0.05,
  },

  // Defensive Line (DE, DT, NT): Pass rush and run stop
  DE: {
    passRush: 0.32,
    runStop: 0.23,
    strength: 0.18,
    speed: 0.18,
    changeOfDirection: 0.04,
    injury: 0.05,
  },

  DT: {
    passRush: 0.23,
    runStop: 0.32,
    strength: 0.27,
    speed: 0.09,
    changeOfDirection: 0.04,
    injury: 0.05,
  },

  NT: {
    passRush: 0.14,
    runStop: 0.37,
    strength: 0.32,
    speed: 0.09,
    changeOfDirection: 0.03,
    injury: 0.05,
  },

  // Linebackers (OLB, ILB, MLB): Versatile defenders
  OLB: {
    tackling: 0.23,
    coverage: 0.18,
    passRush: 0.23,
    runStop: 0.18,
    awareness: 0.09,
    changeOfDirection: 0.04,
    injury: 0.05,
  },

  ILB: {
    tackling: 0.27,
    coverage: 0.13,
    passRush: 0.09,
    runStop: 0.27,
    awareness: 0.13,
    changeOfDirection: 0.06,
    injury: 0.05,
  },

  MLB: {
    tackling: 0.27,
    coverage: 0.13,
    passRush: 0.09,
    runStop: 0.27,
    awareness: 0.13,
    changeOfDirection: 0.06,
    injury: 0.05,
  },

  // Defensive Backs (CB, FS, SS): Coverage specialists (COD crucial for coverage)
  CB: {
    coverage: 0.32,
    tackling: 0.13,
    ballHawk: 0.18,
    speed: 0.18,
    press: 0.09,
    changeOfDirection: 0.08,
    injury: 0.02,
  },

  FS: {
    coverage: 0.27,
    tackling: 0.18,
    ballHawk: 0.23,
    speed: 0.13,
    press: 0.09,
    changeOfDirection: 0.08,
    injury: 0.02,
  },

  SS: {
    coverage: 0.23,
    tackling: 0.27,
    ballHawk: 0.18,
    speed: 0.13,
    press: 0.09,
    changeOfDirection: 0.08,
    injury: 0.02,
  },

  // Special Teams
   K: {
     kickPower: 0.30,
     accuracy: 0.50,
     clutch: 0.15,
     injury: 0.05,
   },

  P: {
    kickPower: 0.38,
    accuracy: 0.38,
    hangTime: 0.19,
    injury: 0.05,
  },

  LS: {
    accuracy: 0.57,
    strength: 0.24,
    awareness: 0.14,
    injury: 0.05,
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
