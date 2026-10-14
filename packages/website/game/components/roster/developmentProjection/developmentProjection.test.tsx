/**
 * DevelopmentProjection Component Tests
 */

import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { DevelopmentProjection } from './developmentProjection';

import type { DevelopmentPrediction, PlayerPotential } from '@game/services/ovrService';

describe('DevelopmentProjection', () => {
  const mockPredictions: DevelopmentPrediction[] = [
    {
      year: 1,
      projectedOVR: 78,
      stage: 'rookie',
    },
    {
      year: 2,
      projectedOVR: 82,
      stage: 'developing',
    },
    {
      year: 3,
      projectedOVR: 85,
      stage: 'prime',
    },
    {
      year: 4,
      projectedOVR: 86,
      stage: 'prime',
    },
    {
      year: 5,
      projectedOVR: 84,
      stage: 'veteran',
    },
  ];

  const mockPotential: PlayerPotential = {
    currentOVR: 75,
    roomToGrow: 15,
    potential: {
      potentialCeiling: 90,
      potentialGrade: 'A',
      yearsToPeak: 3,
      developmentRisk: 'low',
    },
  };

  it('should render development projection card', () => {
    render(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={mockPotential}
        currentAge={23}
      />
    );

    expect(screen.getByText('Development Projection')).toBeInTheDocument();
  });

  it('should display year count in description', () => {
    render(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={mockPotential}
        currentAge={23}
      />
    );

    expect(screen.getByText('5-year outlook starting at age 23')).toBeInTheDocument();
  });

  it('should display potential summary', () => {
    render(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={mockPotential}
        currentAge={23}
      />
    );

    expect(screen.getByText('Current')).toBeInTheDocument();
    expect(screen.getByText('75')).toBeInTheDocument();
    expect(screen.getByText('Potential')).toBeInTheDocument();
    expect(screen.getByText('90')).toBeInTheDocument();
    expect(screen.getByText('Growth')).toBeInTheDocument();
    expect(screen.getByText('+15')).toBeInTheDocument();
  });

  it('should display growth color based on room to grow', () => {
    const { rerender } = render(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={mockPotential}
        currentAge={23}
      />
    );

    // High growth (>5) should be green
    expect(screen.getByText('+15')).toHaveClass('text-green-500');

    const mediumGrowth = {
      ...mockPotential,
      roomToGrow: 3,
    };
    rerender(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={mediumGrowth}
        currentAge={23}
      />
    );
    expect(screen.getByText('+3')).toHaveClass('text-yellow-500');
  });

  it('should render year-by-year projections', () => {
    render(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={mockPotential}
        currentAge={23}
      />
    );

    expect(screen.getByText('Year-by-Year Projection:')).toBeInTheDocument();
    expect(screen.getByText('Year 1')).toBeInTheDocument();
    expect(screen.getByText('Year 2')).toBeInTheDocument();
    expect(screen.getByText('Year 3')).toBeInTheDocument();
  });

  it('should display stage badges', () => {
    render(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={mockPotential}
        currentAge={23}
      />
    );

    expect(screen.getByText('rookie')).toBeInTheDocument();
    expect(screen.getByText('developing')).toBeInTheDocument();
    expect(screen.getAllByText('prime')).toHaveLength(2); // Year 3 and 4
    expect(screen.getByText('veteran')).toBeInTheDocument();
  });

  // The server sends each year's OVR as projectedOVR, and the column read predictedOVR: every
  // year showed empty.
  it("should display each year's projected OVR", () => {
    render(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={mockPotential}
        currentAge={23}
      />
    );

    expect(screen.getByText('78')).toBeInTheDocument();
    expect(screen.getByText('82')).toBeInTheDocument();
    expect(screen.getAllByText('85')).toHaveLength(1); // Year 3
    expect(screen.getByText('86')).toBeInTheDocument();
    expect(screen.getByText('84')).toBeInTheDocument();
  });

  it('should display age for each year', () => {
    render(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={mockPotential}
        currentAge={23}
      />
    );

    expect(screen.getByText('(Age 24)')).toBeInTheDocument();
    expect(screen.getByText('(Age 25)')).toBeInTheDocument();
    expect(screen.getByText('(Age 26)')).toBeInTheDocument();
    expect(screen.getByText('(Age 27)')).toBeInTheDocument();
    expect(screen.getByText('(Age 28)')).toBeInTheDocument();
  });

  it('should render trend icons', () => {
    const { container } = render(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={mockPotential}
        currentAge={23}
      />
    );

    // Should have TrendingUp icons for increasing OVR
    const upIcons = container.querySelectorAll('.lucide-trending-up');
    expect(upIcons.length).toBeGreaterThan(0);
  });

  it('should handle missing potential', () => {
    render(<DevelopmentProjection predictions={mockPredictions} currentAge={23} />);

    expect(screen.queryByText('Current')).not.toBeInTheDocument();
    expect(screen.queryByText('Potential')).not.toBeInTheDocument();
  });

  it('should display development insights', () => {
    render(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={mockPotential}
        currentAge={23}
      />
    );

    expect(screen.getByText('Development Insights:')).toBeInTheDocument();
    expect(screen.getByText(/Young player with high growth potential/)).toBeInTheDocument();
    expect(screen.getByText(/Will reach prime years/)).toBeInTheDocument();
  });

  it('should show declining insight for last stage', () => {
    const decliningPredictions: DevelopmentPrediction[] = [
      { year: 1, projectedOVR: 75, stage: 'veteran' },
      { year: 2, projectedOVR: 72, stage: 'declining' },
    ];

    render(<DevelopmentProjection predictions={decliningPredictions} currentAge={29} />);

    expect(screen.getByText(/Expect decline in later years/)).toBeInTheDocument();
  });

  it('should show significant upside insight for high growth', () => {
    const highGrowthPotential = {
      ...mockPotential,
      roomToGrow: 15,
    };

    render(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={highGrowthPotential}
        currentAge={23}
      />
    );

    expect(screen.getByText(/Significant upside remaining/)).toBeInTheDocument();
  });

  it('should have proper card structure', () => {
    const { container } = render(
      <DevelopmentProjection
        predictions={mockPredictions}
        potential={mockPotential}
        currentAge={23}
      />
    );

    const card = container.querySelector('.rounded-lg');
    expect(card).toBeInTheDocument();
  });

  it('should handle single prediction', () => {
    const singlePrediction: DevelopmentPrediction[] = [
      { year: 1, projectedOVR: 78, stage: 'rookie' },
    ];

    render(<DevelopmentProjection predictions={singlePrediction} currentAge={23} />);

    expect(screen.getByText('1-year outlook starting at age 23')).toBeInTheDocument();
    expect(screen.getByText('Year 1')).toBeInTheDocument();
    expect(screen.getByText('78')).toBeInTheDocument();
  });

  // The server's projection adds fractions year by year: Jordan Love's read 85.60000000000001.
  it('shows each projected OVR as a whole number, as OVR reads everywhere', () => {
    const fractional: DevelopmentPrediction[] = [85.3, 85.45, 85.60000000000001, 85.9].map(
      (projectedOVR, index) => ({ year: index + 1, projectedOVR, stage: 'prime' })
    );
    const { container } = render(
      <DevelopmentProjection predictions={fractional} potential={mockPotential} currentAge={27} />
    );

    expect(container.textContent).not.toMatch(/85\.\d/);
    expect(screen.getAllByText('85')).toHaveLength(2);
    expect(screen.getAllByText('86')).toHaveLength(2);
  });
});
