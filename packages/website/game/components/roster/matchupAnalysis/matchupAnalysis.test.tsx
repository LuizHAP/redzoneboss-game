/**
 * MatchupAnalysis Component Tests
 */

import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { MatchupAnalysis } from './matchupAnalysis';

import type { MatchupAnalysis as MatchupAnalysisType } from '@game/services/ovrService';

describe('MatchupAnalysis', () => {
  const mockAnalysis: MatchupAnalysisType = {
    matchup: {
      offensivePlayer: {
        id: 'off-1',
        name: 'John Doe',
        position: 'WR',
        overallRating: 85,
      },
      defensivePlayer: {
        id: 'def-1',
        name: 'Jane Smith',
        position: 'CB',
        overallRating: 82,
      },
      advantage: 'offense',
      ovrDifference: 3,
      advantagePercentage: 0.65,
      predictedWinProbability: 0.7,
    },
    keyFactors: ['Speed advantage', 'Route running'],
    recommendation: 'Target this matchup for favorable gains',
  };

  it('should render matchup analysis card', () => {
    render(<MatchupAnalysis analysis={mockAnalysis} />);

    expect(screen.getByText('Player Matchup Analysis')).toBeInTheDocument();
  });

  it('should render offensive advantage', () => {
    render(<MatchupAnalysis analysis={mockAnalysis} />);

    expect(screen.getByText('Offensive Advantage')).toBeInTheDocument();
  });

  it('should render defensive advantage', () => {
    const defensiveAnalysis: MatchupAnalysisType = {
      ...mockAnalysis,
      matchup: {
        ...mockAnalysis.matchup,
        advantage: 'defense',
      },
    };

    render(<MatchupAnalysis analysis={defensiveAnalysis} />);

    expect(screen.getByText('Defensive Advantage')).toBeInTheDocument();
  });

  it('should render even matchup', () => {
    const evenAnalysis: MatchupAnalysisType = {
      ...mockAnalysis,
      matchup: {
        ...mockAnalysis.matchup,
        advantage: 'even',
      },
    };

    render(<MatchupAnalysis analysis={evenAnalysis} />);

    expect(screen.getByText('Even Matchup')).toBeInTheDocument();
  });

  it('should display offensive player info', () => {
    render(<MatchupAnalysis analysis={mockAnalysis} />);

    expect(screen.getByText('Offensive Player')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('WR')).toBeInTheDocument();
    expect(screen.getByText('85 OVR')).toBeInTheDocument();
  });

  it('should display defensive player info', () => {
    render(<MatchupAnalysis analysis={mockAnalysis} />);

    expect(screen.getByText('Defensive Player')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
    expect(screen.getByText('CB')).toBeInTheDocument();
    expect(screen.getByText('82 OVR')).toBeInTheDocument();
  });

  it('should display OVR difference with positive sign', () => {
    render(<MatchupAnalysis analysis={mockAnalysis} />);

    expect(screen.getByText('+3')).toBeInTheDocument();
  });

  it('should display OVR difference without sign when zero', () => {
    const evenAnalysis: MatchupAnalysisType = {
      ...mockAnalysis,
      matchup: {
        ...mockAnalysis.matchup,
        ovrDifference: 0,
      },
    };

    render(<MatchupAnalysis analysis={evenAnalysis} />);

    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('should display OVR difference with negative sign', () => {
    const defensiveAnalysis: MatchupAnalysisType = {
      ...mockAnalysis,
      matchup: {
        ...mockAnalysis.matchup,
        ovrDifference: -5,
      },
    };

    render(<MatchupAnalysis analysis={defensiveAnalysis} />);

    expect(screen.getByText('-5')).toBeInTheDocument();
  });

  it('should display advantage percentage label', () => {
    render(<MatchupAnalysis analysis={mockAnalysis} />);

    expect(screen.getByText('Advantage %')).toBeInTheDocument();
  });

  it('should display win probability label', () => {
    render(<MatchupAnalysis analysis={mockAnalysis} />);

    expect(screen.getByText('Win Probability')).toBeInTheDocument();
  });

  it('should render key factors', () => {
    render(<MatchupAnalysis analysis={mockAnalysis} />);

    expect(screen.getByText('Key Factors:')).toBeInTheDocument();
    expect(screen.getByText('Speed advantage')).toBeInTheDocument();
    expect(screen.getByText('Route running')).toBeInTheDocument();
  });

  it('should render tactical recommendation', () => {
    render(<MatchupAnalysis analysis={mockAnalysis} />);

    expect(screen.getByText('Tactical Recommendation:')).toBeInTheDocument();
    expect(screen.getByText('Target this matchup for favorable gains')).toBeInTheDocument();
  });

  it('should not render key factors when empty', () => {
    const noKeyFactors: MatchupAnalysisType = {
      ...mockAnalysis,
      keyFactors: [],
    };

    render(<MatchupAnalysis analysis={noKeyFactors} />);

    expect(screen.queryByText('Key Factors:')).not.toBeInTheDocument();
  });

  it('should highlight offensive player OVR when offense has advantage', () => {
    render(<MatchupAnalysis analysis={mockAnalysis} />);

    const ovrElements = screen.getAllByText('85 OVR');
    expect(ovrElements.length).toBeGreaterThan(0);
  });

  it('should have proper card structure', () => {
    const { container } = render(<MatchupAnalysis analysis={mockAnalysis} />);

    const card = container.querySelector('.rounded-lg');
    expect(card).toBeInTheDocument();
  });
});
