import { describe, expect, it } from 'vitest';

import { blackMondayVerdict } from './blackMondayRule';
import { DISMISSAL } from '../jobThresholds/jobThresholds';

const safe = { score: 60, owner: 60, goal: 'contend' as const };

describe('blackMondayVerdict', () => {
  it('fires for a job score one under the line, not at it', () => {
    expect(blackMondayVerdict({ ...safe, score: DISMISSAL.BLACK_MONDAY_SCORE_UNDER - 1 })).toBe(
      'job_score'
    );
    expect(blackMondayVerdict({ ...safe, score: DISMISSAL.BLACK_MONDAY_SCORE_UNDER })).toBeNull();
  });

  it('fires for an owner one under the line when the goal was contend or playoffs', () => {
    const owner = DISMISSAL.BLACK_MONDAY_OWNER_UNDER - 1;

    expect(blackMondayVerdict({ ...safe, owner, goal: 'contend' })).toBe('owner');
    expect(blackMondayVerdict({ ...safe, owner, goal: 'playoffs' })).toBe('owner');
    expect(blackMondayVerdict({ ...safe, owner, goal: 'above_500' })).toBeNull();
    expect(blackMondayVerdict({ ...safe, owner, goal: 'rebuild' })).toBeNull();
    expect(blackMondayVerdict({ ...safe, owner: DISMISSAL.BLACK_MONDAY_OWNER_UNDER })).toBeNull();
  });

  it('names the job score when both lines are crossed', () => {
    expect(
      blackMondayVerdict({
        score: DISMISSAL.BLACK_MONDAY_SCORE_UNDER - 1,
        owner: DISMISSAL.BLACK_MONDAY_OWNER_UNDER - 1,
        goal: 'contend',
      })
    ).toBe('job_score');
  });
});
