import { JOB_START } from '@endzone/league/domains/job/jobThresholds/jobThresholds';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EmployedOfferFacts } from './employedOfferFacts';

import { makeEmployedOffer } from '@game/__tests__/mocks/employedOffer';
import { renderInDemoLeague } from '@game/__tests__/utils/renderInDemoLeague';

describe('the facts of an employed offer', () => {
  it('shows the team, rank, record, start trust and goal', () => {
    renderInDemoLeague(<EmployedOfferFacts offer={makeEmployedOffer()} />);

    expect(screen.getByText('Carolina Panthers')).toBeInTheDocument();
    expect(screen.getByText('NFC South · fired their coach')).toBeInTheDocument();
    expect(screen.getByText('9th')).toBeInTheDocument();
    expect(screen.getByText('4–13')).toBeInTheDocument();
    expect(screen.getByText('Starts at').nextElementSibling).toHaveTextContent(
      String(JOB_START.NEW_TEAM)
    );
    expect(screen.getByText('Make the playoffs')).toBeInTheDocument();
  });

  it('shows a tie in the record', () => {
    renderInDemoLeague(
      <EmployedOfferFacts offer={makeEmployedOffer({ record: { wins: 4, losses: 12, ties: 1 } })} />
    );

    expect(screen.getByText('4–12–1')).toBeInTheDocument();
  });
});
