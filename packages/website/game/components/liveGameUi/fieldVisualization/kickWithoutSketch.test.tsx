import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { FieldVisualization } from './fieldVisualization';

import type { FieldHighlight, TeamInfo } from '@game/lib/gamePlay/types';

const team = (abbreviation: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor: '#a71930',
  secondaryColor: '#000000',
});

const goal: FieldHighlight = {
  kind: 'field_goal',
  label: '47-YARD FIELD GOAL',
  quarter: 1,
  offenseIsHome: true,
  teamIsHome: true,
  playType: 'field_goal',
  path: { segments: [{ kind: 'kick', from: 73, to: 110, team: 'offense' }] },
  snap: { lineOfScrimmage: 80, firstDownMarker: null },
};

describe('a kick with no sketch (an older play, a reopened or watched game, no rosters)', () => {
  it('shows today’s ball-only replay and draws no player', () => {
    render(
      <FieldVisualization
        lineOfScrimmage={80}
        firstDownMarker={90}
        homeTeam={team('ATL')}
        awayTeam={team('NYJ')}
        isHomePossession
        quarter={1}
        sequence={{ highlight: goal, replayKey: 'snap-1', resting: false }}
      />
    );
    expect(screen.getByTestId('highlight-replay')).toBeInTheDocument();
    expect(screen.queryByTestId('field-players')).not.toBeInTheDocument();
  });
});
