import type { SimulationEvent } from '@endzone/shared/types/simulation';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlayByPlayCommentary } from './playByPlayCommentary';

const kick = (result: string, description: string): SimulationEvent => ({
  timestamp: 1,
  gameId: 'g1',
  quarter: 2,
  time: 'Q2 0:04 TB',
  eventType: result === 'field_goal' ? 'scoring' : 'play',
  description,
  details: { playType: 'field_goal', result, points: result === 'field_goal' ? 3 : 0 },
});

// A missed field goal reads "is NO GOOD", which contains "GOOD", so it got the FG badge too.
describe('PlayByPlayCommentary', () => {
  it('badges a made field goal, not a missed one', () => {
    render(
      <PlayByPlayCommentary
        plays={[
          kick('field_goal', 'TB 44-yard field goal is GOOD'),
          kick('missed', 'TB 52-yard field goal is NO GOOD'),
        ]}
      />
    );

    expect(screen.getAllByText('FG!')).toHaveLength(1);
  });
});
