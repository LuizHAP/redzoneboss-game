/**
 * DepthChartAnalysis Component Tests
 */

import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { DepthChartAnalysis } from './depthChartAnalysis';

describe('DepthChartAnalysis', () => {
  const defaultProps = {
    position: 'WR',
    starters: [
      { id: '1', name: 'John Doe', overallRating: 85 },
      { id: '2', name: 'Jane Smith', overallRating: 82 },
    ],
    backups: [
      { id: '3', name: 'Bob Johnson', overallRating: 78 },
      { id: '4', name: 'Alice Brown', overallRating: 75 },
    ],
    averageStarterOVR: 83.5,
    averageBackupOVR: 76.5,
    depthQuality: 'good' as const,
  };

  it('should render depth chart analysis card', () => {
    render(<DepthChartAnalysis {...defaultProps} />);

    expect(screen.getByText('WR Depth Chart')).toBeInTheDocument();
  });

  it('should display starter and backup counts', () => {
    render(<DepthChartAnalysis {...defaultProps} />);

    expect(screen.getByText(/2 starters/)).toBeInTheDocument();
    expect(screen.getByText(/2 backups/)).toBeInTheDocument();
  });

  it('should display singular form for single starter/backup', () => {
    const singleProps = {
      ...defaultProps,
      starters: [{ id: '1', name: 'John', overallRating: 85 }],
      backups: [{ id: '2', name: 'Jane', overallRating: 80 }],
    };

    render(<DepthChartAnalysis {...singleProps} />);

    expect(screen.getByText(/1 starter/)).toBeInTheDocument();
    expect(screen.getByText(/1 backup/)).toBeInTheDocument();
  });

  it('should display average OVR for starters', () => {
    render(<DepthChartAnalysis {...defaultProps} />);

    expect(screen.getByText('Starters Avg')).toBeInTheDocument();
    expect(screen.getByText('83.5')).toBeInTheDocument();
  });

  it('should display average OVR for backups', () => {
    render(<DepthChartAnalysis {...defaultProps} />);

    expect(screen.getByText('Backups Avg')).toBeInTheDocument();
    expect(screen.getByText('76.5')).toBeInTheDocument();
  });

  it('should display N/A for backups when no backups', () => {
    const noBackups = {
      ...defaultProps,
      backups: [],
      averageBackupOVR: 0,
    };

    render(<DepthChartAnalysis {...noBackups} />);

    expect(screen.getByText('N/A')).toBeInTheDocument();
  });

  it('should display depth quality badge', () => {
    render(<DepthChartAnalysis {...defaultProps} />);

    expect(screen.getByText('GOOD DEPTH')).toBeInTheDocument();
  });

  it('should render all depth quality variants', () => {
    const eliteQuality = { ...defaultProps, depthQuality: 'elite' as const };
    const averageQuality = { ...defaultProps, depthQuality: 'average' as const };
    const poorQuality = { ...defaultProps, depthQuality: 'poor' as const };

    const { rerender } = render(<DepthChartAnalysis {...eliteQuality} />);
    expect(screen.getByText('ELITE DEPTH')).toBeInTheDocument();

    rerender(<DepthChartAnalysis {...averageQuality} />);
    expect(screen.getByText('AVERAGE DEPTH')).toBeInTheDocument();

    rerender(<DepthChartAnalysis {...poorQuality} />);
    expect(screen.getByText('POOR DEPTH')).toBeInTheDocument();
  });

  it('should render starters list with rankings', () => {
    render(<DepthChartAnalysis {...defaultProps} />);

    expect(screen.getByText('Starters:')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Jane Smith')).toBeInTheDocument();
  });

  it('should render backups list with rankings', () => {
    render(<DepthChartAnalysis {...defaultProps} />);

    expect(screen.getByText('Backups:')).toBeInTheDocument();
    expect(screen.getByText('Bob Johnson')).toBeInTheDocument();
    expect(screen.getByText('Alice Brown')).toBeInTheDocument();
  });

  it('should display player OVRs', () => {
    render(<DepthChartAnalysis {...defaultProps} />);

    expect(screen.getByText('85')).toBeInTheDocument();
    expect(screen.getByText('82')).toBeInTheDocument();
    expect(screen.getByText('78')).toBeInTheDocument();
    expect(screen.getByText('75')).toBeInTheDocument();
  });

  it('should display depth quality insight', () => {
    render(<DepthChartAnalysis {...defaultProps} />);

    expect(screen.getByText('Depth Quality Insight:')).toBeInTheDocument();
    expect(screen.getByText(/Solid depth/)).toBeInTheDocument();
  });

  it('should display all depth quality insights', () => {
    const { rerender } = render(<DepthChartAnalysis {...defaultProps} />);

    expect(screen.getByText(/Solid depth/)).toBeInTheDocument();

    const eliteProps = { ...defaultProps, depthQuality: 'elite' as const };
    rerender(<DepthChartAnalysis {...eliteProps} />);
    expect(screen.getByText(/Exceptional depth/)).toBeInTheDocument();

    const averageProps = { ...defaultProps, depthQuality: 'average' as const };
    rerender(<DepthChartAnalysis {...averageProps} />);
    expect(screen.getByText(/Average depth/)).toBeInTheDocument();

    const poorProps = { ...defaultProps, depthQuality: 'poor' as const };
    rerender(<DepthChartAnalysis {...poorProps} />);
    expect(screen.getByText(/Weak depth/)).toBeInTheDocument();
  });

  it('should render progress bars for averages', () => {
    const { container } = render(<DepthChartAnalysis {...defaultProps} />);

    const progressBars = container.querySelectorAll('[role="progressbar"]');
    expect(progressBars.length).toBeGreaterThan(0);
  });

  it('should handle empty backups list', () => {
    const noBackups = {
      ...defaultProps,
      backups: [],
      averageBackupOVR: 0,
    };

    render(<DepthChartAnalysis {...noBackups} />);

    expect(screen.queryByText('Backups:')).not.toBeInTheDocument();
  });

  it('should have proper card structure', () => {
    const { container } = render(<DepthChartAnalysis {...defaultProps} />);

    const card = container.querySelector('.rounded-lg');
    expect(card).toBeInTheDocument();
  });
});
