/**
 * OVRBreakdown Component Tests
 */

import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { OVRBreakdown } from './ovrBreakdown';

import type { OVRCalculationResult } from '@game/services/ovrService';

describe('OVRBreakdown', () => {
  const mockBreakdown: OVRCalculationResult = {
    overallRating: 85,
    breakdown: [
      {
        attributeName: 'speed',
        value: 90,
        weight: 0.2,
        contribution: 18,
      },
      {
        attributeName: 'power',
        value: 75,
        weight: 0.15,
        contribution: 12,
      },
      {
        attributeName: 'vision',
        value: 82,
        weight: 0.25,
        contribution: 21.25,
      },
    ],
  };

  it('should render OVR breakdown card', () => {
    render(<OVRBreakdown breakdown={mockBreakdown} />);

    expect(screen.getByText('OVR Breakdown')).toBeInTheDocument();
    expect(screen.getByText(/Overall Rating:/)).toBeInTheDocument();
  });

  it('should render all attributes with proper formatting', () => {
    const { container } = render(<OVRBreakdown breakdown={mockBreakdown} />);

    expect(container.querySelector('.capitalize')?.textContent).toBe('vision');
    expect(screen.getAllByText('90')).toHaveLength(1);
    expect(screen.getAllByText('75')).toHaveLength(1);
  });

  it('should display attribute values', () => {
    render(<OVRBreakdown breakdown={mockBreakdown} />);

    expect(screen.getByText('90')).toBeInTheDocument();
    expect(screen.getByText('75')).toBeInTheDocument();
    expect(screen.getByText('82')).toBeInTheDocument();
  });

  it('should display weight percentages', () => {
    render(<OVRBreakdown breakdown={mockBreakdown} />);

    expect(screen.getByText('(20% weight)')).toBeInTheDocument();
    expect(screen.getByText('(15% weight)')).toBeInTheDocument();
    expect(screen.getByText('(25% weight)')).toBeInTheDocument();
  });

  it('should display contributions', () => {
    render(<OVRBreakdown breakdown={mockBreakdown} />);

    expect(screen.getByText('Contribution: 18.0')).toBeInTheDocument();
    expect(screen.getByText('Contribution: 12.0')).toBeInTheDocument();
    expect(screen.getByText(/Contribution: 21\.[23]/)).toBeInTheDocument();
  });

  it('should render progress bars', () => {
    const { container } = render(<OVRBreakdown breakdown={mockBreakdown} />);

    const progressBars = container.querySelectorAll('[role="progressbar"]');
    expect(progressBars.length).toBe(3);
  });

  it('should format camelCase attribute names', () => {
    const breakdownWithCamelCase: OVRCalculationResult = {
      overallRating: 80,
      breakdown: [
        {
          attributeName: 'armStrength',
          value: 85,
          weight: 0.2,
          contribution: 17,
        },
      ],
    };

    const { container } = render(<OVRBreakdown breakdown={breakdownWithCamelCase} />);

    const formattedName = container.querySelector('.capitalize');
    expect(formattedName).toBeInTheDocument();
    expect(formattedName?.textContent).toBe('arm Strength');
  });

  it('should sort attributes by contribution descending', () => {
    render(<OVRBreakdown breakdown={mockBreakdown} />);

    const attributes = screen.getAllByText(/Contribution:/);
    expect(attributes.length).toBe(3);

    // First should be Vision (21.25 rounded to 21.3), then Speed (18), then Power (12)
    expect(attributes[0]).toHaveTextContent(/21\.3/);
    expect(attributes[1]).toHaveTextContent(/18\.0/);
    expect(attributes[2]).toHaveTextContent(/12\.0/);
  });

  it('should handle empty breakdown', () => {
    const emptyBreakdown: OVRCalculationResult = {
      overallRating: 0,
      breakdown: [],
    };

    render(<OVRBreakdown breakdown={emptyBreakdown} />);

    expect(screen.getByText('OVR Breakdown')).toBeInTheDocument();
    expect(screen.getByText(/Overall Rating:/)).toBeInTheDocument();
  });

  it('should have proper card structure', () => {
    const { container } = render(<OVRBreakdown breakdown={mockBreakdown} />);

    const card = container.querySelector('.rounded-lg');
    expect(card).toBeInTheDocument();
  });

  it('should display CardDescription with styling', () => {
    const { container } = render(<OVRBreakdown breakdown={mockBreakdown} />);

    const overallRating = container.querySelector('.text-lg.font-bold');
    expect(overallRating).toBeInTheDocument();
    expect(overallRating).toHaveTextContent('85');
  });
});
