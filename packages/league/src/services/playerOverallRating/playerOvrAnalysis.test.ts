import { describe, expect, it } from 'vitest';

import { POSITION_WEIGHTS } from './config';
import { playerOvrAnalysis } from './playerOvrAnalysis';

describe('playerOvrAnalysis', () => {
  it("keeps the card's OVR as the overall, whatever the weighted attributes add up to", () => {
    const analysis = playerOvrAnalysis({ id: 'player-love', position: 'QB', overallRating: 85 });

    expect(analysis.overallRating).toBe(85);
    expect(analysis.breakdown.map((row) => row.attributeName).sort()).toEqual(
      ['accuracy', 'armStrength', 'composure', 'decisionMaking', 'scrambling', 'vision'].sort()
    );
  });

  it('weighs each attribute as the position does, and never lists a made-up 50', () => {
    const analysis = playerOvrAnalysis({ id: 'player-love', position: 'QB', overallRating: 85 });

    for (const row of analysis.breakdown) {
      expect(row.weight).toBe(POSITION_WEIGHTS.QB![row.attributeName]);
      expect(row.contribution).toBeCloseTo(row.value * row.weight);
      expect(row.value).toBeGreaterThan(70);
    }
    expect(analysis.breakdown.map((row) => row.attributeName)).not.toContain('injury');
  });

  it("lists a long snapper's attributes, weighing only those the position weighs", () => {
    const analysis = playerOvrAnalysis({ id: 'player-snapper', position: 'LS', overallRating: 60 });
    const weightOf = (name: string) =>
      analysis.breakdown.find((row) => row.attributeName === name)?.weight;

    expect(analysis.overallRating).toBe(60);
    expect(weightOf('awareness')).toBe(POSITION_WEIGHTS.LS!.awareness);
    expect(weightOf('tackling')).toBe(0);
  });
});
