import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PayrollBar } from './payrollBar';

const base = { payroll: 646_600_000, salaryCap: 255_400_000, salaryFloor: 229_900_000 };

describe('PayrollBar', () => {
  it('shows the payroll against the cap', () => {
    render(<PayrollBar {...base} />);

    expect(screen.getByText('$646.6M')).toBeInTheDocument();
    expect(screen.getByText('/ $255.4M cap')).toBeInTheDocument();
  });

  it('shows the cap space left under the cap', () => {
    render(<PayrollBar {...base} payroll={238_600_000} />);

    expect(screen.getByText('$16.8M cap space')).toBeInTheDocument();
  });

  it('says how far the payroll is over the cap', () => {
    render(<PayrollBar {...base} />);

    expect(screen.getByText('$391.2M over the cap')).toBeInTheDocument();
  });

  it('says the payroll counts the whole roster', () => {
    render(<PayrollBar {...base} />);

    expect(screen.getByText('Counts the whole roster')).toBeInTheDocument();
  });

  it('warns how far the payroll is below the floor', () => {
    render(<PayrollBar {...base} payroll={125_900_000} salaryFloor={253_050_000} />);

    expect(screen.getByText('$127.2M below the $253.1M floor')).toBeInTheDocument();
    expect(screen.getByText('$129.5M cap space')).toBeInTheDocument();
  });

  it('shows no floor warning between the floor and the cap', () => {
    render(<PayrollBar {...base} payroll={240_000_000} />);

    expect(screen.queryByText(/below the .* floor/)).not.toBeInTheDocument();
  });

  it('shows no floor warning at the floor, or when no floor is set', () => {
    const { rerender } = render(<PayrollBar {...base} payroll={229_900_000} />);
    expect(screen.queryByText(/below the .* floor/)).not.toBeInTheDocument();

    rerender(<PayrollBar {...base} payroll={1} salaryFloor={0} />);
    expect(screen.queryByText(/below the .* floor/)).not.toBeInTheDocument();
  });
});
