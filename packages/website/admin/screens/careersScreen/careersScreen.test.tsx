import type { AdminCareer } from '@endzone/league/services/fastForward/listCareers/types';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CareersScreen } from './careersScreen';

const CAREER: AdminCareer = {
  careerId: 'career-1',
  ownerUserId: 'u1',
  ownerUsername: 'luiz',
  ownerIsAdmin: true,
  teamId: 'team-kc',
  teamName: 'Kansas City Chiefs',
  position: { seasonId: 's', year: 2026, week: 19, totalWeeks: 18, stage: 'playoffs' },
  mark: null,
  held: false,
};

describe('the careers screen', () => {
  it('lists each active career with its owner, where it stands and a link to fast-forward it', () => {
    render(
      <CareersScreen
        careers={[
          CAREER,
          {
            ...CAREER,
            careerId: 'career-2',
            ownerUsername: 'maria',
            ownerIsAdmin: false,
            teamName: 'Buffalo Bills',
            position: { ...CAREER.position, week: 4, stage: 'regular' },
            held: true,
          },
        ]}
      />
    );

    const chiefs = screen.getByRole('link', { name: /Kansas City Chiefs/ });
    expect(chiefs).toHaveAttribute('href', '/admin/careers/career-1');
    expect(chiefs).toHaveTextContent('Admin');
    expect(chiefs).toHaveTextContent('2026 · playoffs, semana 19');
    const bills = screen.getByRole('link', { name: /Buffalo Bills/ });
    expect(bills).toHaveTextContent('maria');
    expect(bills).toHaveTextContent('Avançando');
    expect(bills).not.toHaveTextContent('Admin');
  });

  it('says when there is no career', () => {
    render(<CareersScreen careers={[]} />);

    expect(screen.getByText('Nenhuma carreira ativa.')).toBeInTheDocument();
  });
});
