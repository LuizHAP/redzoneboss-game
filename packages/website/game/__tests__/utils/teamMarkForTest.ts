import type { TeamMarkTeam } from '@game/components/team/teamMark/types';

export function teamMarkForTest(abbreviation: string, logoUrl: string | null = null): TeamMarkTeam {
  return {
    city: abbreviation,
    name: 'Team',
    abbreviation,
    primaryColor: '#123456',
    secondaryColor: '#abcdef',
    logoUrl,
  };
}
