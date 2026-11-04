import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RecentMeetings } from './recentMeetings';

import { teamMarkForTest } from '@game/__tests__/utils/teamMarkForTest';

const comparisonTeam = (id: string, abbreviation: string, logoUrl: string | null) => ({
  ...teamMarkForTest(abbreviation),
  logoUrl,
  id,
  conference: 'AFC',
  division: 'West',
});

describe('RecentMeetings', () => {
  it("shows both teams' logos in each meeting", () => {
    render(
      <RecentMeetings
        team1={comparisonTeam('kc', 'KC', '/logos/kc.png')}
        team2={comparisonTeam('lv', 'LV', null)}
        games={[
          {
            id: 'g1',
            homeTeamId: 'kc',
            awayTeamId: 'lv',
            homeScore: 24,
            awayScore: 21,
            scheduledDate: '2026-09-13',
            status: 'completed',
          },
        ]}
      />
    );

    expect(screen.getAllByRole('img', { name: 'KC Team' })[0]!.tagName).toBe('IMG');
    expect(screen.getAllByRole('img', { name: 'LV Team' })[0]!.tagName).not.toBe('IMG');
  });
});
